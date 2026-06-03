"""유효성 검증 라우터 (router/validation_router.py).

- Outside-in 주입: get_db → get_validation_repo → get_validation_probe → get_validation_service.
- Service 가 반환한 Entity 는 반드시 Response 스키마로 변환해 응답한다.
- run 엔드포인트는 NDJSON(application/x-ndjson) 스트리밍으로 파이프라인 이벤트를 중계하며,
  클라이언트 연결 종료(request.is_disconnected())를 감지해 리소스 누수를 방지한다.
"""
from __future__ import annotations

import json
from collections.abc import AsyncGenerator

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.exceptions import HistoryNotFoundError
from app.domain.validation.probes import ValidationProbe
from app.domain.validation.repositories import ValidationRepository
from app.domain.validation.schemas import (
    HistoryListResponse,
    ValidationHistorySchema,
    ValidationHistorySummary,
    ValidationRunRequest,
)
from app.domain.validation.service import ValidationService

router = APIRouter(prefix="/api/validations", tags=["validations"])


# ---- 의존성 체인 ------------------------------------------------------------
def get_validation_repo(db: AsyncSession = Depends(get_db)) -> ValidationRepository:
    return ValidationRepository(db)


def get_validation_probe() -> ValidationProbe:
    return ValidationProbe(
        request_timeout=settings.request_timeout,
        connect_timeout=settings.connect_timeout,
    )


def get_validation_service(
    repo: ValidationRepository = Depends(get_validation_repo),
    probe: ValidationProbe = Depends(get_validation_probe),
) -> ValidationService:
    return ValidationService(repo=repo, probe=probe)


# ---- 파이프라인 실행 (스트리밍) --------------------------------------------
@router.post("/run")
async def run_validation(
    payload: ValidationRunRequest,
    request: Request,
    service: ValidationService = Depends(get_validation_service),
) -> StreamingResponse:
    async def event_stream() -> AsyncGenerator[bytes, None]:
        try:
            async for event in service.run_pipeline(
                base_url=payload.base_url,
                environment=payload.environment,
                operator=payload.operator,
                stop_on_error=payload.stop_on_error,
                openai_request=payload.openai_request,
                a2a_request=payload.a2a_request,
            ):
                # 클라이언트가 연결을 끊었으면 즉시 중단하여 리소스 누수 방지
                if await request.is_disconnected():
                    break
                yield (json.dumps(event, ensure_ascii=False) + "\n").encode("utf-8")
        except Exception as exc:  # noqa: BLE001 - 스트림 내부 오류를 클라이언트에 통지
            err = {"type": "error", "message": str(exc)}
            yield (json.dumps(err, ensure_ascii=False) + "\n").encode("utf-8")

    return StreamingResponse(
        event_stream(),
        media_type="application/x-ndjson",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


# ---- 이력 목록 --------------------------------------------------------------
@router.get("", response_model=HistoryListResponse)
async def list_history(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    service: ValidationService = Depends(get_validation_service),
) -> HistoryListResponse:
    items, total = await service.list_history(limit=limit, offset=offset)
    return HistoryListResponse(
        items=[ValidationHistorySummary.from_entity(e) for e in items],
        total=total,
        limit=limit,
        offset=offset,
    )


# ---- 이력 상세 --------------------------------------------------------------
@router.get("/{history_id}", response_model=ValidationHistorySchema)
async def get_history(
    history_id: int,
    service: ValidationService = Depends(get_validation_service),
) -> ValidationHistorySchema:
    try:
        entity = await service.get_history(history_id)
    except HistoryNotFoundError as exc:
        raise HTTPException(status_code=404, detail=exc.message) from exc
    return ValidationHistorySchema.from_entity(entity)

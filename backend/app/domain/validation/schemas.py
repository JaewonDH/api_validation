"""유효성 검증 API 요청/응답 스키마 (domain/validation/schemas.py).

Router 는 Service 가 반환한 Entity 를 이 스키마로 변환하여 응답한다.
"""
from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field

from app.domain.validation.entities import (
    StepResultEntity,
    ValidationHistoryEntity,
)


class ValidationRunRequest(BaseModel):
    """파이프라인 실행 요청 (마스터 입력 컨트롤러)."""

    base_url: str = Field(..., description="베이스 엔드포인트 주소", examples=["http://localhost:8002"])
    environment: str = Field("Dev", description="환경 (Dev/Stg/Prod)")
    operator: str = Field("anonymous", description="수행자")
    stop_on_error: bool = Field(True, description="에러 발생 시 즉시 중단")
    openai_request: dict[str, Any] | None = Field(None, description="OpenAI 요청 바디 override")
    a2a_request: dict[str, Any] | None = Field(None, description="A2A JSON-RPC 요청 바디 override")


class StepResultSchema(BaseModel):
    step: int
    name: str
    status: str
    target: str | None = None
    status_code: int | None = None
    latency_ms: float | None = None
    ttft_ms: float | None = None
    total_ms: float | None = None
    request_body: Any | None = None
    response_body: Any | None = None
    message: str | None = None
    detail: dict[str, Any] = {}

    @classmethod
    def from_entity(cls, entity: StepResultEntity) -> "StepResultSchema":
        return cls(
            step=entity.step,
            name=entity.name,
            status=entity.status.value,
            target=entity.target,
            status_code=entity.status_code,
            latency_ms=entity.latency_ms,
            ttft_ms=entity.ttft_ms,
            total_ms=entity.total_ms,
            request_body=entity.request_body,
            response_body=entity.response_body,
            message=entity.message,
            detail=entity.detail,
        )


class ValidationHistorySchema(BaseModel):
    id: int
    base_url: str
    environment: str
    operator: str
    overall_status: str
    health_status: str
    openai_status: str
    a2a_status: str
    steps: list[StepResultSchema] = []
    created_at: datetime | None = None

    @classmethod
    def from_entity(cls, entity: ValidationHistoryEntity) -> "ValidationHistorySchema":
        return cls(
            id=entity.id or 0,
            base_url=entity.base_url,
            environment=entity.environment,
            operator=entity.operator,
            overall_status=entity.overall_status.value,
            health_status=entity.health_status.value,
            openai_status=entity.openai_status.value,
            a2a_status=entity.a2a_status.value,
            steps=[StepResultSchema.from_entity(s) for s in entity.steps],
            created_at=entity.created_at,
        )


class ValidationHistorySummary(BaseModel):
    """이력 보드 목록용 요약 (steps 제외)."""

    id: int
    base_url: str
    environment: str
    operator: str
    overall_status: str
    health_status: str
    openai_status: str
    a2a_status: str
    created_at: datetime | None = None

    @classmethod
    def from_entity(cls, entity: ValidationHistoryEntity) -> "ValidationHistorySummary":
        return cls(
            id=entity.id or 0,
            base_url=entity.base_url,
            environment=entity.environment,
            operator=entity.operator,
            overall_status=entity.overall_status.value,
            health_status=entity.health_status.value,
            openai_status=entity.openai_status.value,
            a2a_status=entity.a2a_status.value,
            created_at=entity.created_at,
        )


class HistoryListResponse(BaseModel):
    items: list[ValidationHistorySummary]
    total: int
    limit: int
    offset: int

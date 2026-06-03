"""FastAPI 앱 진입점 (app/main.py).

- 기동 시 모델 메타데이터를 등록(top-level import)하고 테이블을 생성한다.
- CORS 를 프론트엔드 개발 서버에 허용한다.
- 수만 동시접속 대비: uvicorn 워커 다중화 + 스트리밍 응답(NDJSON)으로 백프레셔 처리.
"""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import init_db

# 모델을 top-level 로 import 하여 Base.metadata 에 테이블을 등록한다.
from app.domain.validation import models  # noqa: F401
from app.router.validation_router import router as validation_router


@asynccontextmanager
async def lifespan(_: FastAPI):
    await init_db()
    yield


app = FastAPI(title=settings.app_name, version=settings.app_version, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(validation_router)


@app.get("/health", tags=["meta"])
async def health() -> dict[str, str]:
    """게이트웨이/로드밸런서용 헬스 엔드포인트."""
    return {"status": "UP", "service": settings.app_name}

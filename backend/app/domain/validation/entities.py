"""유효성 검증 도메인 순수 엔티티 (domain/validation/entities.py).

SQLAlchemy · Pydantic 등 인프라/프레임워크에 의존하지 않는 순수 dataclass.
Service 계층이 데이터를 다루는 유일한 표준 규격이다.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from typing import Any


class StepStatus(str, Enum):
    """각 검증 스텝의 상태."""

    PENDING = "pending"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"
    SKIPPED = "skipped"


# 3대 검증 스텝 식별자
STEP_HEALTH = 1
STEP_OPENAI = 2
STEP_A2A = 3

STEP_NAMES: dict[int, str] = {
    STEP_HEALTH: "기본 인프라 헬스체크",
    STEP_OPENAI: "OpenAI 스펙 추론 엔진 검증",
    STEP_A2A: "Google A2A 프로토콜 검증",
}


@dataclass
class StepResultEntity:
    """단일 검증 스텝의 결과."""

    step: int
    name: str
    status: StepStatus = StepStatus.PENDING
    target: str | None = None
    status_code: int | None = None
    latency_ms: float | None = None
    ttft_ms: float | None = None
    total_ms: float | None = None
    request_body: Any | None = None
    response_body: Any | None = None
    message: str | None = None
    # 스텝별 추가 정보 (예: A2A의 Target A/B 세부 결과, 스트리밍 누적 텍스트)
    detail: dict[str, Any] = field(default_factory=dict)


@dataclass
class ValidationHistoryEntity:
    """한 번의 유효성 검증 수행 이력."""

    base_url: str
    environment: str
    operator: str
    overall_status: StepStatus = StepStatus.PENDING
    health_status: StepStatus = StepStatus.PENDING
    openai_status: StepStatus = StepStatus.PENDING
    a2a_status: StepStatus = StepStatus.PENDING
    steps: list[StepResultEntity] = field(default_factory=list)
    id: int | None = None
    created_at: datetime | None = None


def serialize_step(step: StepResultEntity) -> dict[str, Any]:
    """StepResultEntity → JSON 직렬화 가능한 dict (DB 저장 · 스트림 이벤트 공용)."""
    return {
        "step": step.step,
        "name": step.name,
        "status": step.status.value,
        "target": step.target,
        "status_code": step.status_code,
        "latency_ms": step.latency_ms,
        "ttft_ms": step.ttft_ms,
        "total_ms": step.total_ms,
        "request_body": step.request_body,
        "response_body": step.response_body,
        "message": step.message,
        "detail": step.detail,
    }


def deserialize_step(data: dict[str, Any]) -> StepResultEntity:
    """dict → StepResultEntity."""
    return StepResultEntity(
        step=data["step"],
        name=data["name"],
        status=StepStatus(data.get("status", "pending")),
        target=data.get("target"),
        status_code=data.get("status_code"),
        latency_ms=data.get("latency_ms"),
        ttft_ms=data.get("ttft_ms"),
        total_ms=data.get("total_ms"),
        request_body=data.get("request_body"),
        response_body=data.get("response_body"),
        message=data.get("message"),
        detail=data.get("detail") or {},
    )

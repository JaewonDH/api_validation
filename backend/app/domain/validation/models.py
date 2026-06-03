"""유효성 검증 이력 ORM 모델 (domain/validation/models.py).

Base는 반드시 app.core.database 에서 import 한다.
스텝 상세 결과는 JSON 컬럼에 직렬화하여 보관한다.
"""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class ValidationHistory(Base):
    """유효성 검증 1회 수행에 대한 이력 레코드."""

    __tablename__ = "validation_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    base_url: Mapped[str] = mapped_column(String(512), nullable=False)
    environment: Mapped[str] = mapped_column(String(32), default="Dev")
    operator: Mapped[str] = mapped_column(String(128), default="anonymous")

    overall_status: Mapped[str] = mapped_column(String(16), default="pending")
    health_status: Mapped[str] = mapped_column(String(16), default="pending")
    openai_status: Mapped[str] = mapped_column(String(16), default="pending")
    a2a_status: Mapped[str] = mapped_column(String(16), default="pending")

    # list[StepResultEntity] 를 dict 리스트로 직렬화하여 저장
    steps: Mapped[list] = mapped_column(JSON, default=list)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, index=True
    )

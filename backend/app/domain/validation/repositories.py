"""유효성 검증 이력 데이터 접근 계층 (domain/validation/repositories.py).

- 모든 메서드는 인스턴스 메서드 (No @staticmethod).
- DB 조회 결과 ORM 모델은 반드시 _to_entity 로 순수 Entity 변환 후 반환.
- 단일 엔티티 write 의 commit 은 Repository 내부에서 처리.
"""
from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.validation.entities import (
    StepStatus,
    ValidationHistoryEntity,
    deserialize_step,
    serialize_step,
)
from app.domain.validation.models import ValidationHistory


class ValidationRepository:
    """ValidationHistory CRUD 전담 Repository."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    def _to_entity(self, model: ValidationHistory) -> ValidationHistoryEntity:
        return ValidationHistoryEntity(
            id=model.id,
            base_url=model.base_url,
            environment=model.environment,
            operator=model.operator,
            overall_status=StepStatus(model.overall_status),
            health_status=StepStatus(model.health_status),
            openai_status=StepStatus(model.openai_status),
            a2a_status=StepStatus(model.a2a_status),
            steps=[deserialize_step(s) for s in (model.steps or [])],
            created_at=model.created_at,
        )

    async def create(self, entity: ValidationHistoryEntity) -> ValidationHistoryEntity:
        model = ValidationHistory(
            base_url=entity.base_url,
            environment=entity.environment,
            operator=entity.operator,
            overall_status=entity.overall_status.value,
            health_status=entity.health_status.value,
            openai_status=entity.openai_status.value,
            a2a_status=entity.a2a_status.value,
            steps=[serialize_step(s) for s in entity.steps],
        )
        self.db.add(model)
        await self.db.commit()
        await self.db.refresh(model)
        return self._to_entity(model)

    async def list(self, limit: int = 20, offset: int = 0) -> list[ValidationHistoryEntity]:
        stmt = (
            select(ValidationHistory)
            .order_by(ValidationHistory.created_at.desc(), ValidationHistory.id.desc())
            .limit(limit)
            .offset(offset)
        )
        result = await self.db.execute(stmt)
        return [self._to_entity(m) for m in result.scalars().all()]

    async def count(self) -> int:
        result = await self.db.execute(select(func.count()).select_from(ValidationHistory))
        return int(result.scalar_one())

    async def get_by_id(self, history_id: int) -> ValidationHistoryEntity | None:
        model = await self.db.get(ValidationHistory, history_id)
        return self._to_entity(model) if model else None

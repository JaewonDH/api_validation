"""DB 엔진 · 세션 팩토리 · get_db 의존성 (core/database.py).

- Base는 모든 ORM 모델이 상속하는 DeclarativeBase.
- get_db는 FastAPI Depends로 주입되는 AsyncSession 제너레이터.
- init_db는 서버 기동 시 테이블을 생성한다. 모델 메타데이터 등록은
  호출 측(main.py)에서 models 모듈을 top-level import 함으로써 보장한다.
"""
from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings


class Base(DeclarativeBase):
    """모든 ORM 모델의 공통 베이스."""


engine = create_async_engine(settings.database_url, echo=False, future=True)
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """요청 단위 AsyncSession 의존성."""
    async with AsyncSessionLocal() as session:
        yield session


async def init_db() -> None:
    """테이블 생성. 모델은 호출 측에서 미리 import 되어 있어야 한다."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

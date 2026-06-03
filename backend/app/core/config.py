"""애플리케이션 공통 설정 (core/config.py).

환경변수는 `CHECK_` 프리픽스로 주입한다. 예) CHECK_DATABASE_URL=...
"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="CHECK_",
        extra="ignore",
    )

    app_name: str = "사용자 정의 API 파이프라인 유효성 검증 도구"
    app_version: str = "1.0.0"

    # 이력 저장용 DB (async SQLite). Postgres 전환 시 URL만 교체.
    database_url: str = "sqlite+aiosqlite:///./check.db"

    # 검증 대상 호출 타임아웃(초)
    request_timeout: float = 30.0
    connect_timeout: float = 10.0

    # 프론트엔드 개발 서버 CORS 허용 오리진
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
    ]


settings = Settings()

"""도메인 예외 정의 (core/exceptions.py).

Service 계층은 HTTPException을 직접 raise 하지 않고 여기 정의된 도메인 예외를
raise 한다. Router 계층에서 HTTP 예외로 변환한다.
"""


class DomainError(Exception):
    """모든 도메인 예외의 베이스."""

    def __init__(self, message: str) -> None:
        self.message = message
        super().__init__(message)


class HistoryNotFoundError(DomainError):
    """요청한 유효성 검증 이력을 찾을 수 없음."""

    def __init__(self, history_id: int) -> None:
        self.history_id = history_id
        super().__init__(f"유효성 검증 이력 {history_id} 을(를) 찾을 수 없습니다.")


class InvalidEndpointError(DomainError):
    """베이스 엔드포인트 URL이 유효하지 않음."""

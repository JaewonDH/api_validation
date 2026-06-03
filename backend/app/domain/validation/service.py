"""유효성 검증 비즈니스 로직 (domain/validation/service.py).

- Repository · Probe 를 외부(Router)에서 주입받는다. 직접 생성하지 않는다.
- HTTPException / Request 객체를 사용하지 않는다. 도메인 예외만 raise.
- run_pipeline 은 3대 검증을 순차 수행하며 스트림 이벤트(dict)를 yield 하고,
  완료 시 이력을 저장한 뒤 done 이벤트를 yield 한다.
"""
from __future__ import annotations

from collections.abc import AsyncGenerator
from datetime import datetime, timezone
from typing import Any

from app.core.exceptions import HistoryNotFoundError
from app.domain.validation.entities import (
    STEP_A2A,
    STEP_HEALTH,
    STEP_NAMES,
    STEP_OPENAI,
    StepResultEntity,
    StepStatus,
    ValidationHistoryEntity,
    serialize_step,
)
from app.domain.validation.probes import (
    EVT_RAW,
    EVT_RESULT,
    EVT_TOKEN,
    EVT_TTFT,
    ValidationProbe,
)
from app.domain.validation.repositories import ValidationRepository

# 검증 대상에 보낼 기본 요청 바디 (요청에서 override 가능)
DEFAULT_OPENAI_REQUEST: dict[str, Any] = {
    "model": "gpt-4o",
    "messages": [{"role": "user", "content": "안녕하세요! 한 문장으로 자기소개 해주세요."}],
    "stream": True,
}

DEFAULT_A2A_REQUEST: dict[str, Any] = {
    "jsonrpc": "2.0",
    "id": "validate-1",
    "method": "message/send",
    "params": {
        "message": {
            "role": "user",
            "parts": [{"kind": "text", "text": "유효성 검증 메시지"}],
            "messageId": "msg-1",
        }
    },
}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class ValidationService:
    """3대 검증 파이프라인 오케스트레이션 및 이력 관리."""

    def __init__(self, repo: ValidationRepository, probe: ValidationProbe) -> None:
        self.repo = repo
        self.probe = probe

    # ---- 이력 조회 -----------------------------------------------------------
    async def list_history(
        self, limit: int, offset: int
    ) -> tuple[list[ValidationHistoryEntity], int]:
        items = await self.repo.list(limit=limit, offset=offset)
        total = await self.repo.count()
        return items, total

    async def get_history(self, history_id: int) -> ValidationHistoryEntity:
        entity = await self.repo.get_by_id(history_id)
        if entity is None:
            raise HistoryNotFoundError(history_id)
        return entity

    # ---- 파이프라인 실행 (스트리밍) ------------------------------------------
    async def run_pipeline(
        self,
        base_url: str,
        environment: str,
        operator: str,
        stop_on_error: bool,
        openai_request: dict[str, Any] | None,
        a2a_request: dict[str, Any] | None,
    ) -> AsyncGenerator[dict[str, Any], None]:
        base_url = base_url.rstrip("/")
        openai_req = openai_request or DEFAULT_OPENAI_REQUEST
        a2a_req = a2a_request or DEFAULT_A2A_REQUEST

        steps: list[StepResultEntity] = []
        yield self._log(f"사용자 입력 주소 수신: {base_url}")

        # STEP 1 — Health Check
        yield self._status(STEP_HEALTH, StepStatus.RUNNING)
        yield self._log("STEP 1: /health 유효성 체크 시작")
        health = await self.probe.check_health(base_url)
        steps.append(health)
        yield self._result(health)
        yield self._log(
            f"STEP 1: /health {self._verdict(health)} "
            f"(HTTP {health.status_code}, {health.latency_ms}ms)"
        )

        aborted = stop_on_error and health.status == StepStatus.FAILED

        # STEP 2 — OpenAI 스펙 추론 엔진
        if aborted:
            openai = self._skipped(STEP_OPENAI)
            steps.append(openai)
            yield self._status(STEP_OPENAI, StepStatus.SKIPPED)
            yield self._log("STEP 2: 이전 단계 실패로 건너뜀")
        else:
            yield self._status(STEP_OPENAI, StepStatus.RUNNING)
            yield self._log("STEP 2: /v1/chat/completions 추론 엔진 스트리밍 시작")
            openai = StepResultEntity(step=STEP_OPENAI, name=STEP_NAMES[STEP_OPENAI])
            # 토큰/TTFT 를 실시간 중계하면서 최종 결과를 수집한다.
            async for kind, payload in self.probe.stream_openai(base_url, openai_req):
                if kind == EVT_TTFT:
                    yield {"type": "ttft", "ts": _now_iso(), "step": STEP_OPENAI, "ttftMs": payload}
                elif kind == EVT_TOKEN:
                    yield {"type": "token", "ts": _now_iso(), "step": STEP_OPENAI, "content": payload}
                elif kind == EVT_RAW:
                    yield {"type": "raw", "ts": _now_iso(), "step": STEP_OPENAI, "line": payload}
                elif kind == EVT_RESULT:
                    openai = payload
            steps.append(openai)
            yield self._result(openai)
            yield self._log(f"STEP 2: 추론 엔진 {self._verdict(openai)} (TTFT {openai.ttft_ms}ms)")
            if stop_on_error and openai.status == StepStatus.FAILED:
                aborted = True

        # STEP 3 — Google A2A 프로토콜
        if aborted:
            a2a = self._skipped(STEP_A2A)
            steps.append(a2a)
            yield self._status(STEP_A2A, StepStatus.SKIPPED)
            yield self._log("STEP 3: 이전 단계 실패로 건너뜀")
        else:
            yield self._status(STEP_A2A, StepStatus.RUNNING)
            yield self._log("STEP 3: A2A 프로토콜(AgentCard · message/send) 검증 시작")
            a2a = await self.probe.check_a2a(base_url, a2a_req)
            steps.append(a2a)
            yield self._result(a2a)
            yield self._log(f"STEP 3: A2A 프로토콜 {self._verdict(a2a)}")

        # 이력 저장
        overall = self._overall_status(steps)
        entity = ValidationHistoryEntity(
            base_url=base_url,
            environment=environment,
            operator=operator,
            overall_status=overall,
            health_status=health.status,
            openai_status=openai.status,
            a2a_status=a2a.status,
            steps=steps,
        )
        saved = await self.repo.create(entity)
        yield self._log(f"유효성 검증 이력 저장 완료 (No.{saved.id})")
        yield {
            "type": "done",
            "ts": _now_iso(),
            "historyId": saved.id,
            "overall": overall.value,
            "statuses": {
                "health": health.status.value,
                "openai": openai.status.value,
                "a2a": a2a.status.value,
            },
        }

    # ---- 이벤트 빌더 ---------------------------------------------------------
    def _log(self, message: str) -> dict[str, Any]:
        return {"type": "log", "ts": _now_iso(), "message": message}

    def _status(self, step: int, status: StepStatus) -> dict[str, Any]:
        return {"type": "step_status", "ts": _now_iso(), "step": step, "status": status.value}

    def _result(self, step: StepResultEntity) -> dict[str, Any]:
        return {"type": "step_result", "ts": _now_iso(), "step": step.step, "result": serialize_step(step)}

    @staticmethod
    def _skipped(step_no: int) -> StepResultEntity:
        return StepResultEntity(
            step=step_no,
            name=STEP_NAMES[step_no],
            status=StepStatus.SKIPPED,
            message="이전 단계 실패로 건너뜀",
        )

    @staticmethod
    def _verdict(step: StepResultEntity) -> str:
        return "통과" if step.status == StepStatus.SUCCESS else "실패"

    @staticmethod
    def _overall_status(steps: list[StepResultEntity]) -> StepStatus:
        statuses = {s.status for s in steps}
        if StepStatus.FAILED in statuses:
            return StepStatus.FAILED
        if statuses == {StepStatus.SUCCESS}:
            return StepStatus.SUCCESS
        return StepStatus.FAILED

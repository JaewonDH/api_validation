"""검증 대상 엔드포인트 호출 어댑터 (domain/validation/probes.py).

외부 HTTP 호출(httpx) 인프라를 캡슐화한다. Service 에 주입되어 사용되며,
각 메서드는 순수 StepResultEntity 를 만들어 반환한다. OpenAI 스트리밍만
토큰을 실시간 yield 하기 위해 async generator 로 노출한다.
"""
from __future__ import annotations

import json
from collections.abc import AsyncGenerator
from time import perf_counter
from typing import Any

import httpx

from app.domain.validation.entities import (
    STEP_A2A,
    STEP_HEALTH,
    STEP_NAMES,
    STEP_OPENAI,
    StepResultEntity,
    StepStatus,
)

# OpenAI 스트림 소비 시 Service 로 전달하는 이벤트 종류
EVT_TTFT = "ttft"
EVT_TOKEN = "token"
EVT_RAW = "raw"
EVT_RESULT = "result"


def _clip(value: Any, limit: int = 2000) -> Any:
    """응답 바디가 과도하게 큰 경우 잘라서 저장한다."""
    if isinstance(value, str) and len(value) > limit:
        return value[:limit] + "…(truncated)"
    return value


class ValidationProbe:
    """검증 대상 서버를 호출하는 어댑터."""

    def __init__(self, request_timeout: float, connect_timeout: float) -> None:
        self._timeout = httpx.Timeout(request_timeout, connect=connect_timeout)

    # ---- STEP 1: Health Check ------------------------------------------------
    async def check_health(self, base_url: str) -> StepResultEntity:
        url = f"{base_url}/health"
        step = StepResultEntity(step=STEP_HEALTH, name=STEP_NAMES[STEP_HEALTH], target=url)
        start = perf_counter()
        try:
            async with httpx.AsyncClient(timeout=self._timeout) as client:
                resp = await client.get(url)
            step.latency_ms = round((perf_counter() - start) * 1000, 1)
            step.status_code = resp.status_code
            step.response_body = self._safe_json(resp)
            if resp.status_code == 200:
                step.status = StepStatus.SUCCESS
            else:
                step.status = StepStatus.FAILED
                step.message = f"예상치 못한 상태 코드: {resp.status_code}"
        except Exception as exc:  # noqa: BLE001 - 네트워크 오류를 결과로 변환
            step.latency_ms = round((perf_counter() - start) * 1000, 1)
            step.status = StepStatus.FAILED
            step.message = f"요청 실패: {exc!s}"
        return step

    # ---- STEP 2: OpenAI 호환 추론 엔진 (스트리밍) -----------------------------
    async def stream_openai(
        self, base_url: str, request_body: dict[str, Any]
    ) -> AsyncGenerator[tuple[str, Any], None]:
        """OpenAI 호환 /v1/chat/completions 를 스트리밍 소비.

        (EVT_TTFT, ms) → [(EVT_RAW, "data: {...}") · (EVT_TOKEN, text)]* →
        (EVT_RESULT, StepResultEntity) 순으로 yield.
        EVT_RAW 는 대상이 내려준 SSE 라인을 가공 없이 그대로 전달한다.
        """
        url = f"{base_url}/v1/chat/completions"
        step = StepResultEntity(
            step=STEP_OPENAI,
            name=STEP_NAMES[STEP_OPENAI],
            target=url,
            request_body=request_body,
        )
        body = {**request_body, "stream": True}
        start = perf_counter()
        ttft_sent = False
        accumulated = ""
        raw_stream = ""
        try:
            async with httpx.AsyncClient(timeout=self._timeout) as client:
                async with client.stream("POST", url, json=body) as resp:
                    step.status_code = resp.status_code
                    if resp.status_code != 200:
                        raw = await resp.aread()
                        step.status = StepStatus.FAILED
                        step.message = f"예상치 못한 상태 코드: {resp.status_code}"
                        step.response_body = _clip(raw.decode("utf-8", "replace"))
                        step.total_ms = round((perf_counter() - start) * 1000, 1)
                        yield EVT_RESULT, step
                        return

                    async for line in resp.aiter_lines():
                        if not line or not line.startswith("data:"):
                            continue
                        # 원본 SSE 라인을 가공 없이 그대로 화면에 노출
                        raw_stream += line + "\n"
                        yield EVT_RAW, line
                        payload = line[len("data:"):].strip()
                        if payload == "[DONE]":
                            break
                        delta = self._extract_delta(payload)
                        if delta is None:
                            continue
                        if not ttft_sent:
                            step.ttft_ms = round((perf_counter() - start) * 1000, 1)
                            ttft_sent = True
                            yield EVT_TTFT, step.ttft_ms
                        accumulated += delta
                        yield EVT_TOKEN, delta

            step.total_ms = round((perf_counter() - start) * 1000, 1)
            step.detail["answer"] = _clip(accumulated)
            step.detail["raw_stream"] = _clip(raw_stream, 16000)
            if accumulated:
                step.status = StepStatus.SUCCESS
            else:
                step.status = StepStatus.FAILED
                step.message = "스트림에서 토큰을 수신하지 못했습니다."
        except Exception as exc:  # noqa: BLE001
            step.total_ms = round((perf_counter() - start) * 1000, 1)
            step.status = StepStatus.FAILED
            step.message = f"스트리밍 실패: {exc!s}"
            step.detail["answer"] = _clip(accumulated)
            step.detail["raw_stream"] = _clip(raw_stream, 16000)
        yield EVT_RESULT, step

    # ---- STEP 3: Google A2A 프로토콜 -----------------------------------------
    async def check_a2a(
        self, base_url: str, request_body: dict[str, Any]
    ) -> StepResultEntity:
        card_url = f"{base_url}/.well-known/agent-card.json"
        rpc_url = f"{base_url}/"
        step = StepResultEntity(
            step=STEP_A2A,
            name=STEP_NAMES[STEP_A2A],
            target=f"{card_url} , {rpc_url}",
            request_body=request_body,
        )
        start = perf_counter()
        try:
            async with httpx.AsyncClient(timeout=self._timeout) as client:
                # Target A: AgentCard 스펙 검증
                card_resp = await client.get(card_url)
                card_ok, card_detail = self._validate_agent_card(card_resp)
                step.detail["agent_card"] = card_detail

                # Target B: JSON-RPC message/send
                rpc_resp = await client.post(rpc_url, json=request_body)
                rpc_ok, rpc_detail = self._validate_jsonrpc(rpc_resp)
                step.detail["message_send"] = rpc_detail

            step.total_ms = round((perf_counter() - start) * 1000, 1)
            step.status_code = card_resp.status_code
            step.response_body = card_detail.get("card")
            step.status = StepStatus.SUCCESS if (card_ok and rpc_ok) else StepStatus.FAILED
            if step.status == StepStatus.FAILED:
                step.message = "A2A 스펙 검증 실패 (AgentCard 또는 message/send)"
        except Exception as exc:  # noqa: BLE001
            step.total_ms = round((perf_counter() - start) * 1000, 1)
            step.status = StepStatus.FAILED
            step.message = f"요청 실패: {exc!s}"
        return step

    # ---- 내부 유틸 -----------------------------------------------------------
    @staticmethod
    def _safe_json(resp: httpx.Response) -> Any:
        try:
            return resp.json()
        except ValueError:
            return _clip(resp.text)

    @staticmethod
    def _extract_delta(payload: str) -> str | None:
        try:
            obj = json.loads(payload)
            choices = obj.get("choices") or []
            if not choices:
                return None
            delta = choices[0].get("delta") or {}
            return delta.get("content")
        except (ValueError, KeyError, IndexError, AttributeError):
            return None

    @staticmethod
    def _validate_agent_card(resp: httpx.Response) -> tuple[bool, dict[str, Any]]:
        detail: dict[str, Any] = {"status_code": resp.status_code}
        if resp.status_code != 200:
            detail["ok"] = False
            detail["reason"] = f"status {resp.status_code}"
            return False, detail
        try:
            card = resp.json()
        except ValueError:
            detail["ok"] = False
            detail["reason"] = "JSON 파싱 실패"
            return False, detail
        required = ["name", "url", "version", "capabilities"]
        missing = [k for k in required if k not in card]
        detail["card"] = card
        detail["missing_fields"] = missing
        detail["ok"] = not missing
        if missing:
            detail["reason"] = f"필수 필드 누락: {missing}"
        return not missing, detail

    @staticmethod
    def _validate_jsonrpc(resp: httpx.Response) -> tuple[bool, dict[str, Any]]:
        detail: dict[str, Any] = {"status_code": resp.status_code}
        if resp.status_code != 200:
            detail["ok"] = False
            detail["reason"] = f"status {resp.status_code}"
            return False, detail
        try:
            obj = resp.json()
        except ValueError:
            detail["ok"] = False
            detail["reason"] = "JSON 파싱 실패"
            return False, detail
        detail["response"] = _clip(obj)
        if "error" in obj:
            detail["ok"] = False
            detail["reason"] = obj["error"]
            return False, detail
        ok = obj.get("jsonrpc") == "2.0" and "result" in obj
        detail["ok"] = ok
        if not ok:
            detail["reason"] = "JSON-RPC 2.0 result 누락"
        return ok, detail

"""검증 대상(Mock Target) 서비스 — SubAgent 형태 (포트 8002).

유효성 검증 도구가 호출할 3대 엔드포인트를 노출한다:
  - GET  /health                          기본 인프라 헬스체크
  - GET  /v1/models                       OpenAI 호환 모델 목록
  - POST /v1/chat/completions             OpenAI 호환 채팅(스트리밍 SSE 지원)
  - GET  /.well-known/agent-card.json     Google A2A AgentCard
  - POST /                                A2A JSON-RPC 2.0 (message/send)

별도 LLM 없이 mock 응답을 생성한다. 데모/테스트 전용.
"""
from __future__ import annotations

import asyncio
import json
import time
import uuid
from typing import Any

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, StreamingResponse

SERVICE_NAME = "mock-subagent"
SERVICE_VERSION = "1.0.0"
SERVICE_URL = "http://localhost:8002"

app = FastAPI(title="Mock Target SubAgent", version=SERVICE_VERSION)

MOCK_ANSWER = "안녕하세요! 저는 유효성 검증용 목(mock) 추론 엔진입니다. 정상 동작 중입니다."


@app.get("/health")
async def health() -> dict[str, Any]:
    return {
        "status": "UP",
        "service": SERVICE_NAME,
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }


@app.get("/v1/models")
async def list_models() -> dict[str, Any]:
    return {
        "object": "list",
        "data": [
            {"id": "gpt-4o", "object": "model", "owned_by": SERVICE_NAME},
            {"id": "mock-mini", "object": "model", "owned_by": SERVICE_NAME},
        ],
    }


@app.post("/v1/chat/completions")
async def chat_completions(request: Request) -> Any:
    body = await request.json()
    model = body.get("model", "gpt-4o")
    stream = bool(body.get("stream", False))
    created = int(time.time())
    completion_id = f"chatcmpl-{uuid.uuid4().hex[:12]}"

    if not stream:
        return JSONResponse(
            {
                "id": completion_id,
                "object": "chat.completion",
                "created": created,
                "model": model,
                "choices": [
                    {
                        "index": 0,
                        "message": {"role": "assistant", "content": MOCK_ANSWER},
                        "finish_reason": "stop",
                    }
                ],
            }
        )

    async def sse() -> Any:
        # 토큰 단위로 끊어서 SSE 청크 전송 (TTFT 측정 가능하도록 약간의 지연 부여)
        for idx, ch in enumerate(MOCK_ANSWER):
            chunk = {
                "id": completion_id,
                "object": "chat.completion.chunk",
                "created": created,
                "model": model,
                "choices": [{"index": 0, "delta": {"content": ch}, "finish_reason": None}],
            }
            yield f"data: {json.dumps(chunk, ensure_ascii=False)}\n\n"
            await asyncio.sleep(0.02)
        done = {
            "id": completion_id,
            "object": "chat.completion.chunk",
            "created": created,
            "model": model,
            "choices": [{"index": 0, "delta": {}, "finish_reason": "stop"}],
        }
        yield f"data: {json.dumps(done, ensure_ascii=False)}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(sse(), media_type="text/event-stream")


@app.get("/.well-known/agent-card.json")
async def agent_card() -> dict[str, Any]:
    return {
        "name": SERVICE_NAME,
        "description": "유효성 검증 데모용 목(mock) A2A 에이전트",
        "url": SERVICE_URL,
        "version": SERVICE_VERSION,
        "protocolVersion": "0.2.0",
        "capabilities": {"streaming": True, "pushNotifications": False},
        "defaultInputModes": ["text"],
        "defaultOutputModes": ["text"],
        "skills": [
            {
                "id": "echo",
                "name": "Echo Skill",
                "description": "입력 메시지를 처리하고 태스크를 반환합니다.",
                "tags": ["demo"],
            }
        ],
    }


@app.post("/")
async def jsonrpc(request: Request) -> JSONResponse:
    body = await request.json()
    rpc_id = body.get("id")
    method = body.get("method")

    if method != "message/send":
        return JSONResponse(
            {
                "jsonrpc": "2.0",
                "id": rpc_id,
                "error": {"code": -32601, "message": f"Method not found: {method}"},
            }
        )

    task_id = f"task-{uuid.uuid4().hex[:12]}"
    return JSONResponse(
        {
            "jsonrpc": "2.0",
            "id": rpc_id,
            "result": {
                "id": task_id,
                "contextId": f"ctx-{uuid.uuid4().hex[:8]}",
                "status": {"state": "completed"},
                "artifacts": [
                    {
                        "artifactId": f"art-{uuid.uuid4().hex[:8]}",
                        "parts": [{"kind": "text", "text": "태스크 처리 완료 (외부 결제 모듈 호출 성공)"}],
                    }
                ],
                "kind": "task",
            },
        }
    )

# 사용자 정의 API 파이프라인 유효성 검증 도구

베이스 엔드포인트 하나를 입력하면 **3대 검증**을 순차 수행하고, 실시간 스트리밍으로
결과를 보여주며, 매 수행을 이력으로 관리하는 도구입니다.

| 단계 | 검증 항목 | 대상 |
|------|-----------|------|
| STEP 1 | 기본 인프라 헬스체크 | `GET /health` |
| STEP 2 | OpenAI 스펙 추론 엔진 (스트리밍) | `POST /v1/chat/completions` |
| STEP 3 | Google A2A 프로토콜 | `GET /.well-known/agent-card.json` · `POST /` (JSON-RPC 2.0) |

---

## 아키텍처

```
┌────────────────────┐     /api 프록시      ┌──────────────────────────┐
│  Frontend (React)  │  ───────────────▶   │  Backend App (FastAPI)   │
│  FSD · antd · Vite │   NDJSON 스트리밍    │  Clean Architecture       │
└────────────────────┘  ◀───────────────   │  Router→Service→Repo→DB  │
                                            └────────────┬─────────────┘
                                                         │ httpx 검증 호출
                                                         ▼
                                            ┌──────────────────────────┐
                                            │  검증 대상 (Mock SubAgent)│
                                            │  /health · OpenAI · A2A   │
                                            └──────────────────────────┘
```

### Backend (`/backend/app`) — 클린 아키텍처 / DDD
`/docs/file_tree.md`, `/docs/backend_code.md` 규칙을 그대로 따릅니다.

```
app/
├── core/                  config · database(get_db) · exceptions
├── domain/validation/
│   ├── entities.py        순수 dataclass (StepResultEntity, ValidationHistoryEntity)
│   ├── models.py          SQLAlchemy ORM (Base ← core.database)
│   ├── repositories.py    DB CRUD, Model→Entity 변환 (No @staticmethod)
│   ├── probes.py          검증 대상 httpx 호출 어댑터 (인프라)
│   ├── service.py         3대 검증 오케스트레이션 + 스트리밍 + 이력 저장
│   └── schemas.py         Pydantic 요청/응답 (from_entity 매핑)
└── router/
    └── validation_router.py   Depends 체인 + NDJSON 스트리밍 + 연결종료 처리
```

핵심 원칙 준수:
- **Outside-in 주입**: `get_db → get_validation_repo → get_validation_probe → get_validation_service`
- **Entity만 반환**: Repository 는 `_to_entity()` 로 변환된 순수 Entity 만 반환
- **계층 분리**: Service 는 도메인 예외만 raise, Router 가 HTTP 예외로 변환
- **연결 종료 처리**: 스트리밍 중 `request.is_disconnected()` 감지로 리소스 누수 방지

### Frontend (`/frontend/src`) — FSD + Headless UI
`/docs/frontend_rule.md` 의 5파일 컴포넌트 구조와 Arrow Function·Headless UI 분리 규칙을 따릅니다.

```
src/
├── app/         providers(QueryClient·antd) · router · App
├── pages/       ValidationPage (페이지 오케스트레이션 훅)
├── features/
│   ├── validation-runner/   MasterController · StepCard · LogTracker
│   └── validation-history/  HistoryBoard · HistoryDetailModal
└── shared/      api(axios·streaming) · store(zustand) · types · ui · lib
```
각 컴포넌트 = `*.tsx`(View) + `*.hook.ts`(로직) + `*.style.ts` + `*.type.ts` + `index.ts`.
- 서버 상태(이력) → **react-query**, 실시간 실행 상태 → **zustand**, 스트리밍 → fetch ReadableStream.

---

## 실행 방법

### 1) 통합 실행 (Docker Compose) — 권장
```bash
docker compose up -d --build
```
- 프론트엔드: <http://localhost:8080>
- 백엔드 API 문서: <http://localhost:8000/docs>
- 검증 대상 Mock: <http://localhost:8002/health>

> **검증 호출은 프론트엔드가 아니라 백엔드 컨테이너에서 나갑니다.** 따라서 베이스 URL 은
> 백엔드가 도달 가능한 주소여야 합니다. Docker 이미지에는 기본값으로
> **`http://mock-target:8002`** (도커 내부 서비스명)가 미리 채워져 있어, 시작 버튼만 누르면
> 동봉된 Mock 으로 즉시 3단계 검증이 수행됩니다.
> (이 기본값은 빌드 인자 `VITE_DEFAULT_BASE_URL` 로 주입됩니다.)

중지: `docker compose down` (이력 DB 까지 초기화하려면 `docker compose down -v`)

### 2) 로컬 개발 실행
백엔드(App):
```bash
cd backend
py -3 -m venv .venv && .\.venv\Scripts\activate    # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
검증 대상 Mock (별도 터미널):
```bash
cd backend
uvicorn mock_target.main:app --reload --port 8002
```
프론트엔드 (별도 터미널):
```bash
cd frontend
npm install
npm run dev        # http://localhost:5173  (/api → :8000 프록시)
```
로컬 실행 시 베이스 URL 기본값은 `http://localhost:8002` 입니다.

---

## API 요약

| Method | Path | 설명 |
|--------|------|------|
| POST | `/api/validations/run` | 파이프라인 실행 (NDJSON 스트리밍: log·step_status·step_result·ttft·token·done) |
| GET | `/api/validations?limit=&offset=` | 이력 목록 |
| GET | `/api/validations/{id}` | 이력 상세 (스텝별 결과 포함) |

요청 예시:
```json
{ "base_url": "http://mock-target:8002", "environment": "Dev",
  "operator": "홍길동", "stop_on_error": true }
```

---

## 검증 상태

- ✅ 백엔드 단위/통합 동작: 성공·실패(스킵) 경로 모두 확인
- ✅ 프론트엔드 `vite build` + 엄격 `tsc -b`(strict, noUnusedLocals/Parameters) 통과
- ✅ Docker Compose 전체 스택 e2e: nginx 스트리밍 프록시 통해 토큰 실시간 수신 + 이력 영속화 확인

## 품질 게이트
```bash
cd frontend && npm run typecheck   # tsc -b (엄격 타입 검사)
```

/**
 * 유효성 검증 도메인 공유 타입 (shared/types).
 * 여러 컴포넌트·스토어·API 에서 공통 소비하는 타입만 여기에 둔다.
 */

export type StepStatus = "pending" | "running" | "success" | "failed" | "skipped";

export const STEP_HEALTH = 1;
export const STEP_OPENAI = 2;
export const STEP_A2A = 3;

export interface StepResult {
  step: number;
  name: string;
  status: StepStatus;
  target?: string | null;
  status_code?: number | null;
  latency_ms?: number | null;
  ttft_ms?: number | null;
  total_ms?: number | null;
  request_body?: unknown;
  response_body?: unknown;
  message?: string | null;
  detail?: Record<string, unknown>;
}

export interface ValidationHistorySummary {
  id: number;
  base_url: string;
  environment: string;
  operator: string;
  overall_status: StepStatus;
  health_status: StepStatus;
  openai_status: StepStatus;
  a2a_status: StepStatus;
  created_at: string | null;
}

export interface ValidationHistoryDetail extends ValidationHistorySummary {
  steps: StepResult[];
}

export interface HistoryListResponse {
  items: ValidationHistorySummary[];
  total: number;
  limit: number;
  offset: number;
}

export interface RunRequest {
  base_url: string;
  environment: string;
  operator: string;
  stop_on_error: boolean;
  openai_request?: Record<string, unknown> | null;
  a2a_request?: Record<string, unknown> | null;
}

/** 파이프라인 실행 중 백엔드가 NDJSON 으로 흘려보내는 이벤트들. */
export type RunEvent =
  | { type: "log"; ts: string; message: string }
  | { type: "step_status"; ts: string; step: number; status: StepStatus }
  | { type: "step_result"; ts: string; step: number; result: StepResult }
  | { type: "ttft"; ts: string; step: number; ttftMs: number }
  | { type: "token"; ts: string; step: number; content: string }
  | { type: "raw"; ts: string; step: number; line: string }
  | {
      type: "done";
      ts: string;
      historyId: number;
      overall: StepStatus;
      statuses: { health: StepStatus; openai: StepStatus; a2a: StepStatus };
    }
  | { type: "error"; message: string };

export interface LogLine {
  ts: string;
  message: string;
}

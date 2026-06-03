import type { StepResult } from "@/shared/types";

export interface A2APanelsProps {
  /** STEP 3(A2A) 결과. 실행 전/중에는 null 일 수 있다. */
  result: StepResult | null;
}

/** check_a2a 가 detail 에 담아주는 개별 타깃 검증 결과. */
export interface A2ATargetDetail {
  status_code?: number;
  ok?: boolean;
  reason?: unknown;
  card?: unknown;
  missing_fields?: string[];
  response?: unknown;
}

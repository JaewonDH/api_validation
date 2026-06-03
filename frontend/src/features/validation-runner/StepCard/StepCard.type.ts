import type { StepView } from "@/shared/store/validationStore";

export interface StepCardLive {
  answer: string;
  /** 원본 SSE 스트림(data: {...}) 누적 텍스트 */
  raw: string;
  ttft: number | null;
  streaming: boolean;
}

export interface StepCardProps {
  view: StepView;
  /** STEP 2 실시간 스트리밍 데이터 (실행 중일 때만 전달) */
  live?: StepCardLive;
}

export type ViewMode = "playground" | "raw";

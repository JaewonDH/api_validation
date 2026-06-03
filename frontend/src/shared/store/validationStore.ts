/**
 * 파이프라인 실시간 실행 상태 스토어 (shared/store/validationStore.ts).
 * Zustand 전역 클라이언트 상태로, 스트리밍 이벤트를 누적·반영한다.
 * (서버 상태인 이력 목록/상세는 react-query 가 담당하므로 여기서 다루지 않는다.)
 */
import { create } from "zustand";

import type {
  LogLine,
  RunEvent,
  StepResult,
  StepStatus,
} from "@/shared/types";
import { STEP_A2A, STEP_HEALTH, STEP_OPENAI } from "@/shared/types";

export interface StepView {
  step: number;
  status: StepStatus;
  result: StepResult | null;
}

const initialStep = (step: number): StepView => ({
  step,
  status: "pending",
  result: null,
});

interface ValidationState {
  running: boolean;
  progress: number;
  steps: Record<number, StepView>;
  logs: LogLine[];
  liveAnswer: string; // STEP 2 스트리밍 누적 텍스트 (조립된 답변)
  liveRaw: string; // STEP 2 원본 SSE 라인(data: {...}) 누적
  liveTtft: number | null;
  historyId: number | null;
  errorMessage: string | null;

  reset: () => void;
  start: () => void;
  finish: () => void;
  applyEvent: (event: RunEvent) => void;
}

const freshSteps = (): Record<number, StepView> => ({
  [STEP_HEALTH]: initialStep(STEP_HEALTH),
  [STEP_OPENAI]: initialStep(STEP_OPENAI),
  [STEP_A2A]: initialStep(STEP_A2A),
});

const computeProgress = (steps: Record<number, StepView>): number => {
  const total = Object.keys(steps).length;
  const settled = Object.values(steps).filter((s) =>
    ["success", "failed", "skipped"].includes(s.status),
  ).length;
  return Math.round((settled / total) * 100);
};

export const useValidationStore = create<ValidationState>((set) => ({
  running: false,
  progress: 0,
  steps: freshSteps(),
  logs: [],
  liveAnswer: "",
  liveRaw: "",
  liveTtft: null,
  historyId: null,
  errorMessage: null,

  reset: () =>
    set({
      running: false,
      progress: 0,
      steps: freshSteps(),
      logs: [],
      liveAnswer: "",
      liveRaw: "",
      liveTtft: null,
      historyId: null,
      errorMessage: null,
    }),

  start: () =>
    set({
      running: true,
      progress: 0,
      steps: freshSteps(),
      logs: [],
      liveAnswer: "",
      liveRaw: "",
      liveTtft: null,
      historyId: null,
      errorMessage: null,
    }),

  finish: () => set({ running: false }),

  applyEvent: (event) =>
    set((state) => {
      switch (event.type) {
        case "log":
          return {
            logs: [...state.logs, { ts: event.ts, message: event.message }],
          };
        case "step_status": {
          const steps = {
            ...state.steps,
            [event.step]: { ...state.steps[event.step], status: event.status },
          };
          return { steps, progress: computeProgress(steps) };
        }
        case "step_result": {
          const steps = {
            ...state.steps,
            [event.step]: {
              ...state.steps[event.step],
              status: event.result.status,
              result: event.result,
            },
          };
          return { steps, progress: computeProgress(steps) };
        }
        case "ttft":
          return { liveTtft: event.ttftMs };
        case "token":
          return { liveAnswer: state.liveAnswer + event.content };
        case "raw":
          return { liveRaw: state.liveRaw + event.line + "\n" };
        case "done":
          return { historyId: event.historyId, progress: 100, running: false };
        case "error":
          return { errorMessage: event.message, running: false };
        default:
          return {};
      }
    }),
}));

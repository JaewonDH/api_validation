import type { RunRequest, StepStatus } from "@/shared/types";

export interface MasterControllerProps {
  running: boolean;
  progress: number;
  /** 전체 진행 상태 문구 (예: "STEP 2 검증 중...") */
  phaseText: string;
  overallStatus: StepStatus | null;
  onValidate: (config: RunRequest) => void;
  onAbort: () => void;
}

export interface MasterFormState {
  baseUrl: string;
  environment: string;
  operator: string;
  stopOnError: boolean;
}

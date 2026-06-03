import type { StepStatus } from "@/shared/types";

export interface StatusTagProps {
  status: StepStatus;
  /** 라벨 앞에 단계명을 덧붙이고 싶을 때 사용 (예: "헬스") */
  prefix?: string;
}

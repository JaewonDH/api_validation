import type { StepStatus } from "@/shared/types";

export interface DerivedOverall {
  overallStatus: StepStatus | null;
  phaseText: string;
}

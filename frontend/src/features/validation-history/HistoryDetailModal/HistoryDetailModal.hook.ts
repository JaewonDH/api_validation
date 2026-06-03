import { useQuery } from "react-query";

import { fetchHistoryDetail } from "@/shared/api/validationApi";
import type { StepView } from "@/shared/store/validationStore";
import type { StepResult, ValidationHistoryDetail } from "@/shared/types";

export const useHistoryDetailModal = (historyId: number | null, open: boolean) => {
  const { data, isLoading } = useQuery<ValidationHistoryDetail>(
    ["validation-history-detail", historyId],
    () => fetchHistoryDetail(historyId as number),
    { enabled: open && historyId !== null, refetchOnWindowFocus: false },
  );

  // 저장된 StepResult 를 StepCard 가 소비하는 StepView 형태로 변환
  const toView = (result: StepResult): StepView => ({
    step: result.step,
    status: result.status,
    result,
  });

  const views: StepView[] = (data?.steps ?? []).map(toView);

  return { detail: data, views, isLoading };
};

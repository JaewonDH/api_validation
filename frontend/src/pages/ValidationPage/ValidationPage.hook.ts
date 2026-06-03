import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "react-query";

import { HISTORY_QUERY_KEY } from "@/features/validation-history/HistoryBoard";
import { streamValidation } from "@/shared/api/validationApi";
import type { StepView } from "@/shared/store/validationStore";
import { useValidationStore } from "@/shared/store/validationStore";
import type { RunRequest, StepStatus } from "@/shared/types";
import { STEP_A2A, STEP_HEALTH, STEP_OPENAI } from "@/shared/types";

const STEP_LABEL: Record<number, string> = {
  [STEP_HEALTH]: "1단계(헬스체크)",
  [STEP_OPENAI]: "2단계(OpenAI)",
  [STEP_A2A]: "3단계(A2A)",
};

const deriveOverall = (steps: Record<number, StepView>): StepStatus | null => {
  const values = Object.values(steps).map((s) => s.status);
  if (values.some((s) => s === "failed" || s === "skipped")) return "failed";
  if (values.every((s) => s === "success")) return "success";
  return null;
};

export const useValidationPage = () => {
  const queryClient = useQueryClient();

  const start = useValidationStore((s) => s.start);
  const finish = useValidationStore((s) => s.finish);
  const applyEvent = useValidationStore((s) => s.applyEvent);
  const running = useValidationStore((s) => s.running);
  const progress = useValidationStore((s) => s.progress);
  const steps = useValidationStore((s) => s.steps);
  const logs = useValidationStore((s) => s.logs);
  const liveAnswer = useValidationStore((s) => s.liveAnswer);
  const liveRaw = useValidationStore((s) => s.liveRaw);
  const liveTtft = useValidationStore((s) => s.liveTtft);
  const historyId = useValidationStore((s) => s.historyId);
  const errorMessage = useValidationStore((s) => s.errorMessage);

  const abortRef = useRef<AbortController | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const handleValidate = useCallback(
    async (config: RunRequest) => {
      start();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        await streamValidation(config, {
          signal: controller.signal,
          onEvent: (event) => {
            applyEvent(event);
            if (event.type === "done") {
              void queryClient.invalidateQueries([HISTORY_QUERY_KEY]);
            }
          },
        });
      } catch (err) {
        if (!controller.signal.aborted) {
          applyEvent({ type: "error", message: (err as Error).message });
        }
      } finally {
        finish();
        abortRef.current = null;
      }
    },
    [start, finish, applyEvent, queryClient],
  );

  const handleAbort = useCallback(() => {
    abortRef.current?.abort();
    finish();
  }, [finish]);

  const openDetail = useCallback((id: number) => {
    setSelectedId(id);
    setModalOpen(true);
  }, []);

  const closeDetail = useCallback(() => setModalOpen(false), []);

  // 진행 상태 문구 derivation
  const runningStep = Object.values(steps).find((s) => s.status === "running");
  const overallStatus = running ? null : deriveOverall(steps);
  const phaseText = running
    ? runningStep
      ? `🔄 ${STEP_LABEL[runningStep.step]} 검증 중...`
      : "🔄 준비 중..."
    : historyId !== null
      ? "✅ 검증 완료"
      : "⚪ 대기 중";

  return {
    running,
    progress,
    steps,
    logs,
    liveAnswer,
    liveRaw,
    liveTtft,
    historyId,
    errorMessage,
    overallStatus,
    phaseText,
    selectedId,
    modalOpen,
    handleValidate,
    handleAbort,
    openDetail,
    closeDetail,
  };
};

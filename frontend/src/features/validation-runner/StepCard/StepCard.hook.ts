import { useMemo, useState } from "react";

import { STEP_OPENAI } from "@/shared/types";

import type { StepCardProps, ViewMode } from "./StepCard.type";

const stringify = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
};

export const useStepCard = ({ view, live }: StepCardProps) => {
  const [viewMode, setViewMode] = useState<ViewMode>("playground");
  const [headersOpen, setHeadersOpen] = useState(false);

  const result = view.result;
  const isOpenAiStep = view.step === STEP_OPENAI;

  // 실시간(live) 또는 저장된 결과에서 답변 텍스트를 선택
  const answerText = useMemo(() => {
    if (live?.streaming || (isOpenAiStep && live?.answer)) {
      return live?.answer ?? "";
    }
    const detailAnswer = result?.detail?.answer;
    return typeof detailAnswer === "string" ? detailAnswer : "";
  }, [live, isOpenAiStep, result]);

  const ttftMs = live?.ttft ?? result?.ttft_ms ?? null;

  // 원본 SSE 스트림: 실행 중에는 live.raw, 이력 조회 시에는 저장된 detail.raw_stream
  const rawStreamText = useMemo(() => {
    if (live && (live.streaming || live.raw)) {
      return live.raw;
    }
    const detailRaw = result?.detail?.raw_stream;
    return typeof detailRaw === "string" ? detailRaw : "";
  }, [live, result]);

  return {
    viewMode,
    setViewMode,
    headersOpen,
    setHeadersOpen,
    result,
    isOpenAiStep,
    answerText,
    rawStreamText,
    ttftMs,
    requestBodyText: stringify(result?.request_body),
    responseBodyText: stringify(result?.response_body),
    stringify,
  };
};

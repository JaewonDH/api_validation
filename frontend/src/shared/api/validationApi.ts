/**
 * 유효성 검증 API 호출 (shared/api/validationApi.ts).
 * - 이력 목록/상세는 axios(REST).
 * - 파이프라인 실행은 fetch 스트리밍(NDJSON) 으로 이벤트를 콜백 전달한다.
 *   (EventSource 는 GET 만 지원하므로 POST 스트림은 fetch + ReadableStream 사용)
 */
import { API_BASE, apiClient } from "@/shared/api/client";
import type {
  HistoryListResponse,
  RunEvent,
  RunRequest,
  ValidationHistoryDetail,
} from "@/shared/types";

export const fetchHistoryList = async (
  limit = 20,
  offset = 0,
): Promise<HistoryListResponse> => {
  const { data } = await apiClient.get<HistoryListResponse>("/api/validations", {
    params: { limit, offset },
  });
  return data;
};

export const fetchHistoryDetail = async (
  id: number,
): Promise<ValidationHistoryDetail> => {
  const { data } = await apiClient.get<ValidationHistoryDetail>(
    `/api/validations/${id}`,
  );
  return data;
};

export interface StreamHandlers {
  onEvent: (event: RunEvent) => void;
  signal?: AbortSignal;
}

/** 파이프라인을 실행하고 서버가 흘려보내는 NDJSON 이벤트를 순차 콜백한다. */
export const streamValidation = async (
  req: RunRequest,
  { onEvent, signal }: StreamHandlers,
): Promise<void> => {
  const res = await fetch(`${API_BASE}/api/validations/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`파이프라인 실행 실패 (HTTP ${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const flushLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      onEvent(JSON.parse(trimmed) as RunEvent);
    } catch {
      // 부분 청크 — 무시 (정상적으로는 발생하지 않음)
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newlineIdx = buffer.indexOf("\n");
    while (newlineIdx >= 0) {
      flushLine(buffer.slice(0, newlineIdx));
      buffer = buffer.slice(newlineIdx + 1);
      newlineIdx = buffer.indexOf("\n");
    }
  }
  flushLine(buffer);
};

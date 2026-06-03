import { useMemo } from "react";

import type { StepStatus } from "@/shared/types";

import type { A2APanelsProps, A2ATargetDetail } from "./A2APanels.type";

const stringify = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
};

/** 개별 타깃 검증 결과(detail.ok)를 화면 상태값으로 환산. */
const toSubStatus = (detail?: A2ATargetDetail): StepStatus => {
  if (!detail || detail.ok === undefined) return "pending";
  return detail.ok ? "success" : "failed";
};

export const useA2APanels = ({ result }: A2APanelsProps) => {
  const detail = result?.detail as
    | { agent_card?: A2ATargetDetail; message_send?: A2ATargetDetail }
    | undefined;
  const agentCard = detail?.agent_card;
  const messageSend = detail?.message_send;

  // 백엔드 target 은 "{card_url} , {rpc_url}" 형식으로 합쳐서 내려온다.
  const [cardUrl, rpcUrl] = useMemo(() => {
    const parts = (result?.target ?? "").split(",").map((s) => s.trim());
    return [parts[0] ?? "", parts[1] ?? ""];
  }, [result]);

  return {
    agentCard,
    messageSend,
    cardUrl,
    rpcUrl,
    cardStatus: toSubStatus(agentCard),
    rpcStatus: toSubStatus(messageSend),
    requestBodyText: stringify(result?.request_body),
    cardBodyText: stringify(agentCard?.card),
    rpcResponseText: stringify(messageSend?.response),
    cardReason: stringify(agentCard?.reason),
    rpcReason: stringify(messageSend?.reason),
  };
};

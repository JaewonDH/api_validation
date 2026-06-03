import { useEffect, useRef, useState } from "react";

import type { LogTrackerProps } from "./LogTracker.type";

export const useLogTracker = ({ logs }: LogTrackerProps) => {
  const [autoScroll, setAutoScroll] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoScroll) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [logs, autoScroll]);

  const formatTime = (iso: string): string => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleTimeString("ko-KR", { hour12: false });
  };

  return { autoScroll, setAutoScroll, bottomRef, formatTime };
};

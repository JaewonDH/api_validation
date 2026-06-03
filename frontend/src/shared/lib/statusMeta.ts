/**
 * 검증 상태 → 표시 메타(색상·라벨·이모지) 매핑 (shared/lib/statusMeta.ts).
 */
import type { StepStatus } from "@/shared/types";

export interface StatusMeta {
  label: string;
  color: string; // antd Tag color
  emoji: string;
}

const META: Record<StepStatus, StatusMeta> = {
  pending: { label: "대기 중", color: "default", emoji: "⚪" },
  running: { label: "진행 중", color: "processing", emoji: "🔄" },
  success: { label: "성공", color: "success", emoji: "🟢" },
  failed: { label: "실패", color: "error", emoji: "🔴" },
  skipped: { label: "건너뜀", color: "warning", emoji: "⚠️" },
};

export const getStatusMeta = (status: StepStatus): StatusMeta =>
  META[status] ?? META.pending;

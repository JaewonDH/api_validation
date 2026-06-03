import { Tag } from "antd";
import type { FC } from "react";

import { getStatusMeta } from "@/shared/lib/statusMeta";

import type { StatusTagProps } from "./StatusTag.type";

export const StatusTag: FC<StatusTagProps> = ({ status, prefix }) => {
  const meta = getStatusMeta(status);
  return (
    <Tag color={meta.color}>
      {meta.emoji} {prefix ? `${prefix} ` : ""}
      {meta.label}
    </Tag>
  );
};

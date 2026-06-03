import { ReloadOutlined } from "@ant-design/icons";
import { Button, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import type { FC } from "react";

import type { ValidationHistorySummary } from "@/shared/types";
import { StatusTag } from "@/shared/ui/StatusTag";

import { useHistoryBoard } from "./HistoryBoard.hook";
import * as S from "./HistoryBoard.style";
import type { HistoryBoardProps } from "./HistoryBoard.type";

export const HistoryBoard: FC<HistoryBoardProps> = ({ onSelect }) => {
  const { items, isLoading, isFetching, refetch, formatDate } = useHistoryBoard();

  const columns: ColumnsType<ValidationHistorySummary> = [
    { title: "No", dataIndex: "id", key: "id", width: 64 },
    {
      title: "수행 일시",
      dataIndex: "created_at",
      key: "created_at",
      width: 180,
      render: (v: string | null) => formatDate(v),
    },
    { title: "수행자", dataIndex: "operator", key: "operator", width: 130 },
    {
      title: "대상 베이스 URL",
      dataIndex: "base_url",
      key: "base_url",
      render: (v: string) => <S.UrlCell>{v}</S.UrlCell>,
    },
    { title: "환경", dataIndex: "environment", key: "environment", width: 80 },
    {
      title: "3대 검증 상태",
      key: "statuses",
      width: 260,
      render: (_, row) => (
        <S.StatusGroup>
          <StatusTag status={row.health_status} prefix="헬스" />
          <StatusTag status={row.openai_status} prefix="OpenAI" />
          <StatusTag status={row.a2a_status} prefix="A2A" />
        </S.StatusGroup>
      ),
    },
    {
      title: "상세",
      key: "detail",
      width: 90,
      render: (_, row) => (
        <Button size="small" onClick={() => onSelect(row.id)}>
          상세
        </Button>
      ),
    },
  ];

  return (
    <S.BoardCard
      title="최근 유효성 체크 이력 (Validation History Board)"
      size="small"
      extra={
        <Button
          size="small"
          icon={<ReloadOutlined />}
          loading={isFetching}
          onClick={() => refetch()}
        >
          새로고침
        </Button>
      }
    >
      <Table<ValidationHistorySummary>
        rowKey="id"
        size="small"
        loading={isLoading}
        columns={columns}
        dataSource={items}
        pagination={{ pageSize: 5, hideOnSinglePage: true }}
      />
    </S.BoardCard>
  );
};

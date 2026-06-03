import { Modal, Spin } from "antd";
import type { FC } from "react";

import { StepCard } from "@/features/validation-runner/StepCard";

import { useHistoryDetailModal } from "./HistoryDetailModal.hook";
import * as S from "./HistoryDetailModal.style";
import type { HistoryDetailModalProps } from "./HistoryDetailModal.type";

export const HistoryDetailModal: FC<HistoryDetailModalProps> = ({
  historyId,
  open,
  onClose,
}) => {
  const { detail, views, isLoading } = useHistoryDetailModal(historyId, open);

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={920}
      title={`이력 상세 — No.${historyId ?? "-"}`}
      destroyOnClose
    >
      {isLoading || !detail ? (
        <div style={{ textAlign: "center", padding: 48 }}>
          <Spin />
        </div>
      ) : (
        <>
          <S.MetaBar>
            <S.MetaItem>
              <b>수행자</b> {detail.operator}
            </S.MetaItem>
            <S.MetaItem>
              <b>환경</b> {detail.environment}
            </S.MetaItem>
            <S.MetaItem>
              <b>대상</b> {detail.base_url}
            </S.MetaItem>
            <S.MetaItem>
              <b>일시</b>{" "}
              {detail.created_at
                ? new Date(detail.created_at).toLocaleString("ko-KR", { hour12: false })
                : "-"}
            </S.MetaItem>
          </S.MetaBar>

          {views.map((view) => (
            <StepCard key={view.step} view={view} />
          ))}
        </>
      )}
    </Modal>
  );
};

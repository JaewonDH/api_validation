import { Alert, Tag } from "antd";
import type { FC } from "react";

import type { StepStatus } from "@/shared/types";
import { StatusTag } from "@/shared/ui/StatusTag";

import { useA2APanels } from "./A2APanels.hook";
import * as S from "./A2APanels.style";
import type { A2APanelsProps } from "./A2APanels.type";

interface TargetBlockProps {
  title: string;
  method: string;
  url: string;
  status: StepStatus;
  statusCode?: number | null;
  requestBody?: string;
  emptyRequestLabel?: string;
  responseBody?: string;
  reason?: string;
}

/** 단일 A2A 타깃(요청 설정 + 테스트 결과)을 좌우 패널로 렌더하는 내부 서브컴포넌트. */
const TargetBlock: FC<TargetBlockProps> = ({
  title,
  method,
  url,
  status,
  statusCode,
  requestBody,
  emptyRequestLabel,
  responseBody,
  reason,
}) => (
  <S.TargetSection>
    <S.TargetHeader>
      <S.TargetTitle>{title}</S.TargetTitle>
      <StatusTag status={status} />
    </S.TargetHeader>

    {url && <S.TargetLine>Target: {url}</S.TargetLine>}

    {reason && status === "failed" && (
      <Alert type="error" showIcon message={reason} style={{ marginBottom: 12 }} />
    )}

    <S.SplitLayout>
      {/* 좌측: API 요청 설정 */}
      <S.Panel>
        <S.PanelTitle>■ API 요청 설정</S.PanelTitle>
        <Tag color="geekblue">{method}</Tag>
        <S.CodeBlock>
          {requestBody || emptyRequestLabel || "(요청 바디 없음)"}
        </S.CodeBlock>
      </S.Panel>

      {/* 우측: 테스트 결과 */}
      <S.Panel>
        <S.PanelTitle>■ 테스트 결과</S.PanelTitle>
        <S.MetricRow>
          {statusCode !== null && statusCode !== undefined && (
            <Tag color="blue">상태 코드: {statusCode}</Tag>
          )}
        </S.MetricRow>
        <S.CodeBlock>{responseBody || "(응답 본문 없음)"}</S.CodeBlock>
      </S.Panel>
    </S.SplitLayout>
  </S.TargetSection>
);

export const A2APanels: FC<A2APanelsProps> = (props) => {
  const {
    agentCard,
    messageSend,
    cardUrl,
    rpcUrl,
    cardStatus,
    rpcStatus,
    requestBodyText,
    cardBodyText,
    rpcResponseText,
    cardReason,
    rpcReason,
  } = useA2APanels(props);

  return (
    <>
      <TargetBlock
        title="Target A · AgentCard 스펙 검증"
        method="GET"
        url={cardUrl}
        status={cardStatus}
        statusCode={agentCard?.status_code}
        emptyRequestLabel="(GET 요청 · 바디 없음)"
        responseBody={cardBodyText}
        reason={cardReason}
      />
      <TargetBlock
        title="Target B · message/send (JSON-RPC)"
        method="POST"
        url={rpcUrl}
        status={rpcStatus}
        statusCode={messageSend?.status_code}
        requestBody={requestBodyText}
        responseBody={rpcResponseText}
        reason={rpcReason}
      />
    </>
  );
};

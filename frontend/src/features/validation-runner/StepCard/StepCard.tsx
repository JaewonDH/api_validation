import { Alert, Radio, Tag } from "antd";
import type { FC } from "react";

import { A2APanels } from "@/features/validation-runner/A2APanels";
import { STEP_A2A, STEP_HEALTH, STEP_OPENAI } from "@/shared/types";
import { StatusTag } from "@/shared/ui/StatusTag";

import { useStepCard } from "./StepCard.hook";
import * as S from "./StepCard.style";
import type { StepCardProps } from "./StepCard.type";

const METHOD_LABEL: Record<number, string> = {
  [STEP_HEALTH]: "GET",
  [STEP_OPENAI]: "POST",
  [STEP_A2A]: "GET · POST",
};

const Metric: FC<{ label: string; value?: number | string | null; suffix?: string }> = ({
  label,
  value,
  suffix,
}) => {
  if (value === null || value === undefined || value === "") return null;
  return (
    <Tag color="blue">
      {label}: {value}
      {suffix ?? ""}
    </Tag>
  );
};

export const StepCard: FC<StepCardProps> = (props) => {
  const { view, live } = props;
  const {
    viewMode,
    setViewMode,
    result,
    isOpenAiStep,
    answerText,
    rawStreamText,
    ttftMs,
    requestBodyText,
    responseBodyText,
  } = useStepCard(props);

  const title = `[STEP ${view.step}] ${view.result?.name ?? "검증 단계"}`;

  return (
    <S.StepWrapper
      title={title}
      size="small"
      extra={<StatusTag status={view.status} />}
    >
      {result?.target && view.step !== STEP_A2A && (
        <S.TargetLine>Target: {result.target}</S.TargetLine>
      )}

      {result?.message && view.status === "failed" && (
        <Alert
          type="error"
          showIcon
          message={result.message}
          style={{ marginBottom: 12 }}
        />
      )}

      {view.step === STEP_A2A ? (
        <A2APanels result={result ?? null} />
      ) : (
        <S.SplitLayout>
        {/* 좌측: API 요청 설정 */}
        <S.Panel>
          <S.PanelTitle>■ API 요청 설정</S.PanelTitle>
          <Tag color="geekblue">{METHOD_LABEL[view.step] ?? "GET"}</Tag>
          {requestBodyText ? (
            <S.CodeBlock>{requestBodyText}</S.CodeBlock>
          ) : (
            <S.CodeBlock>{`(요청 바디 없음)`}</S.CodeBlock>
          )}
        </S.Panel>

        {/* 우측: 결과 / 스트리밍 */}
        <S.Panel>
          <S.PanelTitle>
            {isOpenAiStep ? "■ 실시간 스트리밍 결과" : "■ 테스트 결과"}
          </S.PanelTitle>

          <S.MetricRow>
            <Metric label="상태 코드" value={result?.status_code} />
            <Metric label="응답 시간" value={result?.latency_ms} suffix="ms" />
            <Metric label="TTFT" value={ttftMs} suffix="ms" />
            <Metric label="전체 시간" value={result?.total_ms} suffix="ms" />
          </S.MetricRow>

          {isOpenAiStep ? (
            <>
              <Radio.Group
                size="small"
                value={viewMode}
                onChange={(e) => setViewMode(e.target.value)}
              >
                <Radio.Button value="playground">플레이그라운드</Radio.Button>
                <Radio.Button value="raw">Raw</Radio.Button>
              </Radio.Group>
              {viewMode === "playground" ? (
                <S.AnswerBox>
                  🤖 {answerText}
                  {live?.streaming && <S.Cursor>&nbsp;</S.Cursor>}
                </S.AnswerBox>
              ) : (
                <S.CodeBlock>
                  {rawStreamText
                    ? rawStreamText
                    : "(아직 수신된 SSE 청크가 없습니다)"}
                  {live?.streaming && rawStreamText ? "\n▌" : ""}
                </S.CodeBlock>
              )}
            </>
          ) : (
            responseBodyText && <S.CodeBlock>{responseBodyText}</S.CodeBlock>
          )}
        </S.Panel>
        </S.SplitLayout>
      )}
    </S.StepWrapper>
  );
};

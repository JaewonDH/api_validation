import { Card } from "antd";
import styled from "styled-components";

export const StepWrapper = styled(Card)`
  margin-bottom: 16px;

  .ant-card-head-title {
    font-weight: 700;
  }
`;

export const TargetLine = styled.div`
  font-family: "Courier New", monospace;
  font-size: 12px;
  color: #595959;
  margin-bottom: 12px;
  word-break: break-all;
`;

export const SplitLayout = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

export const Panel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

export const PanelTitle = styled.div`
  font-weight: 600;
  font-size: 13px;
  color: #262626;
`;

export const MetricRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
`;

export const CodeBlock = styled.pre`
  background: #1f1f1f;
  color: #d4d4d4;
  padding: 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.5;
  max-height: 260px;
  overflow: auto;
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
`;

export const AnswerBox = styled.div`
  background: #f6ffed;
  border: 1px solid #b7eb8f;
  border-radius: 6px;
  padding: 12px;
  min-height: 120px;
  max-height: 260px;
  overflow: auto;
  font-size: 14px;
  line-height: 1.6;
  white-space: pre-wrap;
`;

export const Cursor = styled.span`
  display: inline-block;
  width: 8px;
  background: #52c41a;
  animation: blink 1s steps(2, start) infinite;
  @keyframes blink {
    to {
      visibility: hidden;
    }
  }
`;

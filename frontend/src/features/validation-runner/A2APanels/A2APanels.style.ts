import styled from "styled-components";

export const TargetSection = styled.div`
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 12px;
  background: #fafafa;

  &:last-child {
    margin-bottom: 0;
  }
`;

export const TargetHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
`;

export const TargetTitle = styled.div`
  font-weight: 600;
  font-size: 13px;
  color: #262626;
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
  font-size: 12px;
  color: #595959;
`;

export const MetricRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

export const CodeBlock = styled.pre`
  background: #1f1f1f;
  color: #d4d4d4;
  padding: 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.5;
  max-height: 240px;
  overflow: auto;
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
`;

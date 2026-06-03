import { Card } from "antd";
import styled from "styled-components";

export const ControllerCard = styled(Card)`
  margin-bottom: 16px;
  border: 1px solid #d6e4ff;
  background: #f0f5ff;
`;

export const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
  margin-bottom: 12px;
`;

export const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

export const Label = styled.span`
  font-size: 12px;
  font-weight: 600;
  color: #1d39c4;
`;

export const ProgressRow = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 8px;
`;

export const PhaseText = styled.span`
  font-weight: 600;
  white-space: nowrap;
`;

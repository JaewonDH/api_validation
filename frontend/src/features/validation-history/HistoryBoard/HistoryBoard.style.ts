import { Card } from "antd";
import styled from "styled-components";

export const BoardCard = styled(Card)`
  margin-bottom: 16px;
`;

export const StatusGroup = styled.div`
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
`;

export const UrlCell = styled.span`
  font-family: "Courier New", monospace;
  font-size: 12px;
  word-break: break-all;
`;

import styled from "styled-components";

export const Wrapper = styled.div`
  border: 1px solid #303030;
  border-radius: 8px;
  background: #0b0e14;
  color: #c9d1d9;
  overflow: hidden;
`;

export const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: #161b22;
  font-weight: 600;
  font-size: 13px;
`;

export const Console = styled.div`
  height: 160px;
  overflow-y: auto;
  padding: 8px 12px;
  font-family: "Courier New", monospace;
  font-size: 12px;
  line-height: 1.6;
`;

export const Line = styled.div`
  white-space: pre-wrap;
  word-break: break-all;
`;

export const Stamp = styled.span`
  color: #58a6ff;
  margin-right: 8px;
`;

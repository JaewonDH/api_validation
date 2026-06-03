import styled from "styled-components";

export const Page = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 16px 24px 220px; /* 하단 고정 로그 트래커 공간 확보 */
`;

export const Header = styled.header`
  padding: 16px 20px;
  margin-bottom: 16px;
  background: linear-gradient(90deg, #1d39c4, #2f54eb);
  color: #fff;
  border-radius: 8px;

  h1 {
    margin: 0;
    font-size: 20px;
    font-weight: 700;
  }

  p {
    margin: 4px 0 0;
    font-size: 13px;
    opacity: 0.85;
  }
`;

export const SectionDivider = styled.div`
  height: 1px;
  background: #f0f0f0;
  margin: 8px 0 16px;
`;

export const LogDock = styled.div`
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 12px 24px;
  background: rgba(255, 255, 255, 0.96);
  border-top: 1px solid #d9d9d9;
  backdrop-filter: blur(4px);
  z-index: 10;

  > div {
    max-width: 1200px;
    margin: 0 auto;
  }
`;

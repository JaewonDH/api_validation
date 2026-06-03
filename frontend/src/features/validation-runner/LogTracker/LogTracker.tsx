import { Checkbox } from "antd";
import type { FC } from "react";

import { useLogTracker } from "./LogTracker.hook";
import * as S from "./LogTracker.style";
import type { LogTrackerProps } from "./LogTracker.type";

export const LogTracker: FC<LogTrackerProps> = ({ logs }) => {
  const { autoScroll, setAutoScroll, bottomRef, formatTime } = useLogTracker({ logs });

  return (
    <S.Wrapper>
      <S.Header>
        <span>■ 글로벌 공통 실행 로그 트래커</span>
        <Checkbox
          checked={autoScroll}
          onChange={(e) => setAutoScroll(e.target.checked)}
          style={{ color: "#c9d1d9" }}
        >
          자동 스크롤
        </Checkbox>
      </S.Header>
      <S.Console>
        {logs.length === 0 && <S.Line>유효성 검증을 시작하면 로그가 표시됩니다.</S.Line>}
        {logs.map((log, idx) => (
          <S.Line key={`${log.ts}-${idx}`}>
            <S.Stamp>[{formatTime(log.ts)}]</S.Stamp>
            {log.message}
          </S.Line>
        ))}
        <div ref={bottomRef} />
      </S.Console>
    </S.Wrapper>
  );
};

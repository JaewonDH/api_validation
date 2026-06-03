import { Alert } from "antd";
import type { FC } from "react";

import { HistoryBoard } from "@/features/validation-history/HistoryBoard";
import { HistoryDetailModal } from "@/features/validation-history/HistoryDetailModal";
import { LogTracker } from "@/features/validation-runner/LogTracker";
import { MasterController } from "@/features/validation-runner/MasterController";
import { StepCard } from "@/features/validation-runner/StepCard";
import { STEP_A2A, STEP_HEALTH, STEP_OPENAI } from "@/shared/types";

import { useValidationPage } from "./ValidationPage.hook";
import * as S from "./ValidationPage.style";

export const ValidationPage: FC = () => {
  const vm = useValidationPage();

  return (
    <S.Page>
      <S.Header>
        <h1>사용자 정의 API 파이프라인 유효성 검증 도구</h1>
        <p>Health Check · OpenAI 스펙 · Google A2A 프로토콜을 한 번에 검증하고 이력으로 관리합니다.</p>
      </S.Header>

      <MasterController
        running={vm.running}
        progress={vm.progress}
        phaseText={vm.phaseText}
        overallStatus={vm.overallStatus}
        onValidate={vm.handleValidate}
        onAbort={vm.handleAbort}
      />

      <HistoryBoard onSelect={vm.openDetail} />

      {vm.errorMessage && (
        <Alert
          type="error"
          showIcon
          closable
          message="파이프라인 실행 오류"
          description={vm.errorMessage}
          style={{ marginBottom: 16 }}
        />
      )}

      <S.SectionDivider />

      <StepCard view={vm.steps[STEP_HEALTH]} />
      <StepCard
        view={vm.steps[STEP_OPENAI]}
        live={{
          answer: vm.liveAnswer,
          raw: vm.liveRaw,
          ttft: vm.liveTtft,
          streaming: vm.running,
        }}
      />
      <StepCard view={vm.steps[STEP_A2A]} />

      <HistoryDetailModal
        historyId={vm.selectedId}
        open={vm.modalOpen}
        onClose={vm.closeDetail}
      />

      <S.LogDock>
        <LogTracker logs={vm.logs} />
      </S.LogDock>
    </S.Page>
  );
};

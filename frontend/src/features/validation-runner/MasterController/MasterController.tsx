import { SearchOutlined } from "@ant-design/icons";
import { Button, Checkbox, Input, Progress, Select, Space } from "antd";
import type { FC } from "react";

import { StatusTag } from "@/shared/ui/StatusTag";

import { useMasterController } from "./MasterController.hook";
import * as S from "./MasterController.style";
import type { MasterControllerProps } from "./MasterController.type";

const ENV_OPTIONS = ["Dev", "Stg", "Prod"].map((v) => ({ label: v, value: v }));

export const MasterController: FC<MasterControllerProps> = ({
  running,
  progress,
  phaseText,
  overallStatus,
  onValidate,
  onAbort,
}) => {
  const { form, setField, canSubmit, handleValidate } = useMasterController(onValidate);

  return (
    <S.ControllerCard title="0단계: 마스터 입력 컨트롤러 (Endpoint Configuration)" size="small">
      <S.Row>
        <S.Field style={{ flex: "1 1 360px" }}>
          <S.Label>베이스 엔드포인트 주소 (Base Endpoint URL)</S.Label>
          <Input
            placeholder="https://api.myservice.com"
            value={form.baseUrl}
            disabled={running}
            onChange={(e) => setField("baseUrl", e.target.value)}
            onPressEnter={handleValidate}
            allowClear
          />
        </S.Field>

        <S.Field>
          <S.Label>환경 선택</S.Label>
          <Select
            style={{ width: 120 }}
            value={form.environment}
            disabled={running}
            options={ENV_OPTIONS}
            onChange={(v) => setField("environment", v)}
          />
        </S.Field>

        <S.Field>
          <S.Label>수행자</S.Label>
          <Input
            style={{ width: 160 }}
            value={form.operator}
            disabled={running}
            onChange={(e) => setField("operator", e.target.value)}
          />
        </S.Field>
      </S.Row>

      <Space size="large" align="center">
        <Checkbox
          checked={form.stopOnError}
          disabled={running}
          onChange={(e) => setField("stopOnError", e.target.checked)}
        >
          에러 발생 시 즉시 중단
        </Checkbox>

        {running ? (
          <Button danger onClick={onAbort}>
            중지 (Abort)
          </Button>
        ) : (
          <Button
            type="primary"
            icon={<SearchOutlined />}
            disabled={!canSubmit}
            onClick={handleValidate}
          >
            유효성 체크 시작 (Validate)
          </Button>
        )}
      </Space>

      <S.ProgressRow>
        <S.PhaseText>전체 진행 상태: {phaseText}</S.PhaseText>
        <Progress percent={progress} style={{ flex: 1 }} status={running ? "active" : undefined} />
        {overallStatus && <StatusTag status={overallStatus} />}
      </S.ProgressRow>
    </S.ControllerCard>
  );
};

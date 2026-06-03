import { useState } from "react";

import type { RunRequest } from "@/shared/types";

import type { MasterControllerProps, MasterFormState } from "./MasterController.type";

// 검증 HTTP 호출은 "백엔드"에서 나가므로, 백엔드가 도달 가능한 주소여야 한다.
// - Docker Compose 실행: 빌드 시 VITE_DEFAULT_BASE_URL=http://mock-target:8002 주입
// - 로컬 dev 실행:        주입 없음 → http://localhost:8002 (호스트의 Mock)
const DEFAULT_BASE_URL: string =
  import.meta.env.VITE_DEFAULT_BASE_URL ?? "http://localhost:8002";

const DEFAULT_FORM: MasterFormState = {
  baseUrl: DEFAULT_BASE_URL,
  environment: "Dev",
  operator: "홍길동(Mngr)",
  stopOnError: true,
};

export const useMasterController = (
  onValidate: MasterControllerProps["onValidate"],
) => {
  const [form, setForm] = useState<MasterFormState>(DEFAULT_FORM);

  const setField = <K extends keyof MasterFormState>(
    key: K,
    value: MasterFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const canSubmit = form.baseUrl.trim().length > 0;

  const handleValidate = () => {
    if (!canSubmit) return;
    const config: RunRequest = {
      base_url: form.baseUrl.trim(),
      environment: form.environment,
      operator: form.operator.trim() || "anonymous",
      stop_on_error: form.stopOnError,
    };
    onValidate(config);
  };

  return { form, setField, canSubmit, handleValidate };
};

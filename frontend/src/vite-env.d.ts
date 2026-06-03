/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API 베이스 URL (비우면 프록시 사용) */
  readonly VITE_API_BASE_URL?: string;
  /** 검증 대상 기본 베이스 URL (백엔드가 도달 가능한 주소) */
  readonly VITE_DEFAULT_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/**
 * 공통 axios 인스턴스 (shared/api/client.ts).
 * baseURL 은 비워두고 Vite 프록시(/api → :8000) 또는 nginx 프록시를 경유한다.
 * 인터셉터에서 인증 토큰 주입 / 공통 에러 핸들링을 수행한다.
 */
import axios, { AxiosError } from "axios";

export const API_BASE: string = import.meta.env.VITE_API_BASE_URL ?? "";

export const apiClient = axios.create({
  baseURL: API_BASE,
  timeout: 60_000,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  // 예) JWT 토큰 주입 지점
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ detail?: string }>) => {
    const message =
      error.response?.data?.detail ?? error.message ?? "알 수 없는 오류가 발생했습니다.";
    return Promise.reject(new Error(message));
  },
);

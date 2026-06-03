import { useQuery } from "react-query";

import { fetchHistoryList } from "@/shared/api/validationApi";
import type { HistoryListResponse } from "@/shared/types";

export const HISTORY_QUERY_KEY = "validation-history";

export const useHistoryBoard = () => {
  const { data, isLoading, isFetching, refetch } = useQuery<HistoryListResponse>(
    [HISTORY_QUERY_KEY],
    () => fetchHistoryList(20, 0),
    { refetchOnWindowFocus: false, keepPreviousData: true },
  );

  const formatDate = (iso: string | null): string => {
    if (!iso) return "-";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString("ko-KR", { hour12: false });
  };

  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    isLoading,
    isFetching,
    refetch,
    formatDate,
  };
};

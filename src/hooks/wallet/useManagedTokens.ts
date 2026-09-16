"use client";

import { useQuery } from "@tanstack/react-query";
import type { WalletTokenConfig } from "@/lib/wallet/managed-tokens";

async function fetchManagedTokens(): Promise<WalletTokenConfig[]> {
  const res = await fetch("/api/wallet/tokens");
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? "Error al cargar tokens");
  return json.tokens ?? [];
}

const openQueryOptions = {
  staleTime: Number.POSITIVE_INFINITY,
  refetchOnMount: false as const,
  refetchOnWindowFocus: false as const,
  refetchInterval: false as const,
};

export function useManagedTokens() {
  return useQuery({
    queryKey: ["wallet-managed-tokens"],
    queryFn: fetchManagedTokens,
    ...openQueryOptions,
  });
}

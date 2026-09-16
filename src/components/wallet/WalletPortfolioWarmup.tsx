"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { WALLET_APP_OPEN_EVENT } from "@/hooks/useAppOpenEffect";
import type { Address } from "viem";
import { useManagedTokens } from "@/hooks/wallet/useManagedTokens";
import { useWalletSession } from "@/hooks/wallet/useWalletSession";
import {
  fetchLocalBalances,
  fetchSimulatedCredits,
} from "@/hooks/wallet/usePortfolio";
import { fetchBnbUsd } from "@/lib/wallet/prices";
import { getWalletTokens } from "@/lib/wallet/tokens";

/** Precarga saldos al abrir la app (no en bucle mientras está en uso). */
export function WalletPortfolioWarmup() {
  const { address, mode } = useWalletSession();
  const { data: managedTokens } = useManagedTokens();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (mode !== "local" || !address) return;

    const prefetch = () => {
      const tokens = getWalletTokens(managedTokens);
      const tokensKey = tokens.map((t) => t.id).join(",");

      void queryClient.prefetchQuery({
        queryKey: ["local-balances", address, tokensKey],
        queryFn: () => fetchLocalBalances(address as Address, tokens),
        staleTime: Number.POSITIVE_INFINITY,
      });
      void queryClient.prefetchQuery({
        queryKey: ["wallet-simulated-credits", address],
        queryFn: () => fetchSimulatedCredits(address),
        staleTime: Number.POSITIVE_INFINITY,
      });
      void queryClient.prefetchQuery({
        queryKey: ["bnb-usd"],
        queryFn: fetchBnbUsd,
        staleTime: Number.POSITIVE_INFINITY,
      });
    };

    window.addEventListener(WALLET_APP_OPEN_EVENT, prefetch);
    return () => window.removeEventListener(WALLET_APP_OPEN_EVENT, prefetch);
  }, [address, managedTokens, mode, queryClient]);

  return null;
}

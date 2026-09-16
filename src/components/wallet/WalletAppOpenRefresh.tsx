"use client";

import { useCallback, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useAppOpenEffect,
  WALLET_APP_OPEN_EVENT,
} from "@/hooks/useAppOpenEffect";
import { useWalletSession } from "@/hooks/wallet/useWalletSession";

/** Refresca datos de wallet solo al abrir la app o volver a la pestaña. */
export function WalletAppOpenRefresh() {
  const queryClient = useQueryClient();
  const { address } = useWalletSession();
  const normalized = address?.toLowerCase() ?? "";

  const refreshOnOpen = useCallback(() => {
    window.dispatchEvent(new Event(WALLET_APP_OPEN_EVENT));

    void queryClient.invalidateQueries({ queryKey: ["wallet-managed-tokens"] });
    void queryClient.invalidateQueries({ queryKey: ["bnb-usd"] });
    void queryClient.invalidateQueries({ queryKey: ["token-usd-batch"] });

    if (!normalized) return;

    void queryClient.invalidateQueries({ queryKey: ["local-balances"] });
    void queryClient.invalidateQueries({ queryKey: ["wallet-simulated-credits"] });
    void queryClient.invalidateQueries({ queryKey: ["wallet-notifications", normalized] });
  }, [normalized, queryClient]);

  useAppOpenEffect(refreshOnOpen);

  useEffect(() => {
    if (!normalized) return;
    refreshOnOpen();
  }, [normalized, refreshOnOpen]);

  return null;
}

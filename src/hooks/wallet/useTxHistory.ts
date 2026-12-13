"use client";

import { useEffect, useMemo, useState } from "react";
import { useWalletSession } from "./useWalletSession";
import { loadTxHistory, type StoredTx } from "@/lib/wallet/tx-history";
import {
  getMockTransactions,
  isWalletMockEnabled,
} from "@/lib/wallet/mock-wallet";

function mergeTxs(primary: StoredTx[], secondary: StoredTx[]): StoredTx[] {
  const seen = new Set<string>();
  const out: StoredTx[] = [];
  for (const tx of [...primary, ...secondary]) {
    if (seen.has(tx.hash)) continue;
    seen.add(tx.hash);
    out.push(tx);
  }
  return out.sort((a, b) => b.timestamp - a.timestamp);
}

export function useTxHistory() {
  const { address } = useWalletSession();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    window.addEventListener("wallet-tx-saved", bump);
    return () => window.removeEventListener("wallet-tx-saved", bump);
  }, []);

  return useMemo(() => {
    const local = loadTxHistory(address ?? undefined);
    if (!address || !isWalletMockEnabled()) return local;
    return mergeTxs(local, getMockTransactions(address));
  }, [address, tick]);
}

export function notifyTxSaved(): void {
  window.dispatchEvent(new Event("wallet-tx-saved"));
}

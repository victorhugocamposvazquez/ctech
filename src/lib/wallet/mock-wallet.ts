import { parseUnits, type Address, isAddress } from "viem";
import type { SimulatedBalanceMaps } from "./simulated-credit";
import type { StoredTx } from "./tx-history";
import mockData from "./mock-data.json";

type MockBalanceRow = {
  tokenId?: string;
  symbol?: string;
  contract?: string;
  decimals: number;
  amount: string;
};

type MockTxRow = {
  hash: string;
  counterparty: string;
  symbol: string;
  amount: string;
  direction: "in" | "out";
  hoursAgo: number;
};

/**
 * Mock de saldo/movimientos para la wallet PWA.
 *
 * Activo por defecto (demo JSON). Desactivar con NEXT_PUBLIC_WALLET_USE_MOCK=0.
 * Se aplica a la wallet activa de la PWA (local o externa).
 */
export function isWalletMockEnabled(): boolean {
  const forced = process.env.NEXT_PUBLIC_WALLET_USE_MOCK?.trim();
  if (forced === "0" || forced === "false") return false;
  if (forced === "1" || forced === "true") return true;
  // Por defecto ON: el usuario dicta saldos en mock-data.json sin depender de Supabase.
  return true;
}

export function getMockBalances(_walletAddress?: string): SimulatedBalanceMaps {
  const byTokenId: Record<string, string> = {};
  const byContract: Record<string, string> = {};

  for (const row of mockData.balances as MockBalanceRow[]) {
    let raw: bigint;
    try {
      raw = parseUnits(row.amount.trim(), row.decimals);
    } catch {
      continue;
    }
    if (raw <= 0n) continue;

    if (row.tokenId) {
      byTokenId[row.tokenId] = raw.toString();
    }

    const contract = row.contract?.trim().toLowerCase();
    if (contract && isAddress(contract, { strict: false })) {
      byContract[contract] = raw.toString();
    }
  }

  return { byTokenId, byContract };
}

export function hasMockBalances(credits: SimulatedBalanceMaps): boolean {
  return (
    Object.keys(credits.byTokenId).length > 0 ||
    Object.keys(credits.byContract).length > 0
  );
}

export function getMockTransactions(walletAddress: string): StoredTx[] {
  const address = walletAddress.trim().toLowerCase() as Address;
  if (!isAddress(address, { strict: false })) return [];

  const now = Date.now();

  return (mockData.transactions as MockTxRow[])
    .map((row): StoredTx | null => {
      const counterparty = row.counterparty.trim().toLowerCase() as Address;
      if (!isAddress(counterparty, { strict: false })) return null;

      const direction = row.direction === "in" ? "in" : "out";
      const hours = Number(row.hoursAgo);
      const timestamp = now - (Number.isFinite(hours) ? hours : 1) * 3_600_000;

      if (direction === "out") {
        return {
          hash: row.hash,
          from: address,
          to: counterparty,
          symbol: row.symbol,
          amount: row.amount,
          timestamp,
          direction: "out",
        };
      }

      return {
        hash: row.hash,
        from: counterparty,
        to: address,
        symbol: row.symbol,
        amount: row.amount,
        timestamp,
        direction: "in",
      };
    })
    .filter((tx): tx is StoredTx => tx != null)
    .sort((a, b) => b.timestamp - a.timestamp);
}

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
 * Mock de saldo/movimientos para la wallet PWA cuando no hay Supabase
 * (o si se fuerza con NEXT_PUBLIC_WALLET_USE_MOCK=1).
 */
export function isWalletMockEnabled(): boolean {
  const forced = process.env.NEXT_PUBLIC_WALLET_USE_MOCK?.trim();
  if (forced === "1" || forced === "true") return true;
  if (forced === "0" || forced === "false") return false;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return !url || !anon;
}

export function getMockWalletAddress(): string | null {
  const raw = (mockData as { walletAddress?: string }).walletAddress?.trim();
  if (!raw || !isAddress(raw, { strict: false })) return null;
  return raw.toLowerCase();
}

export function isMockWalletAddress(address: string): boolean {
  const target = getMockWalletAddress();
  if (!target) return true;
  return address.trim().toLowerCase() === target;
}

export function getMockBalances(walletAddress?: string): SimulatedBalanceMaps {
  const empty: SimulatedBalanceMaps = { byTokenId: {}, byContract: {} };
  if (walletAddress && !isMockWalletAddress(walletAddress)) return empty;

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

export function getMockTransactions(walletAddress: string): StoredTx[] {
  const address = walletAddress.trim().toLowerCase() as Address;
  if (!isAddress(address, { strict: false })) return [];
  if (!isMockWalletAddress(address)) return [];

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

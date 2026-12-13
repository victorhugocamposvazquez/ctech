import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeWalletAddress } from "@/lib/wallet/managed-tokens";
import {
  getMockBalances,
  isWalletMockEnabled,
} from "@/lib/wallet/mock-wallet";
import { getSimulatedBalances } from "@/lib/wallet/simulated-credit";
import { isAddress } from "viem";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const rawAddress = url.searchParams.get("address")?.trim() ?? "";

  if (!isAddress(rawAddress, { strict: false })) {
    return NextResponse.json({ error: "Dirección inválida" }, { status: 400 });
  }

  const address = normalizeWalletAddress(rawAddress);

  if (isWalletMockEnabled()) {
    const { byTokenId, byContract } = getMockBalances(address);
    return NextResponse.json({
      balances: byTokenId,
      balancesByContract: byContract,
      mock: true,
    });
  }

  try {
    const supabase = createAdminClient();
    const { byTokenId, byContract } = await getSimulatedBalances(
      supabase,
      address
    );

    return NextResponse.json({
      balances: byTokenId,
      balancesByContract: byContract,
    });
  } catch (err) {
    // Sin Supabase usable: degradar a mock JSON
    const { byTokenId, byContract } = getMockBalances(address);
    return NextResponse.json({
      balances: byTokenId,
      balancesByContract: byContract,
      mock: true,
      warning: err instanceof Error ? err.message : String(err),
    });
  }
}

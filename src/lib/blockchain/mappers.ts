import {
  BlockchainTransaction,
  BlockchainBlock,
  BlockchainAddress,
  BlockchainDailyBlock,
} from "./types";

export function toBlockchainTransaction(data: unknown): BlockchainTransaction {
  const d = data as { hash: string; size: number };
  return {
    hash: d.hash,
    size: d.size,
  };
}

export function toBlockchainBlock(data: unknown): BlockchainBlock {
  const d = data as {
    hash: string;
    height: number;
    tx: BlockchainTransaction[];
  };
  return {
    hash: d.hash,
    height: d.height,
    transaction: d.tx,
  };
}

export function toBlockchainAddress(data: unknown): BlockchainAddress {
  const d = data as {
    address: string;
    total_received?: number;
    total_sent?: number;
    final_balance?: number;
    txs?: unknown[];
  };
  return {
    address: d.address,
    totalReceived: d.total_received ?? undefined,
    totalSent: d.total_sent ?? undefined,
    finalBalance: d.final_balance ?? undefined,
    txs: (d.txs ?? []).map(toBlockchainTransaction),
  };
}

export function toBlocksByDay(data: unknown): {
  blocks: BlockchainDailyBlock[];
} {
  const arr = data as Array<{ hash: string; height: number; time: number }>;
  return {
    blocks: (arr ?? []).map((b) => ({
      hash: b.hash,
      height: b.height,
      time: b.time,
    })),
  };
}

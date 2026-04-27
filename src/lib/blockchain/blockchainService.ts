import { BaseCacheService } from "../cache/baseCache";
import {
  BlockchainBlock,
  BlockchainTransaction,
  BlockchainAddress,
  BlockchainDailyEnergy,
  BlockchainDailyEnergyBlocks,
} from "./types";
import { CACHE_TTL, getBlocksByDayTTL } from "../cache/constants";
import {
  toBlockchainBlock,
  toBlockchainTransaction,
  toBlockchainAddress,
  toBlocksByDay,
} from "./mappers";

export class BlockchainService {
  private readonly baseUrl: string;
  private readonly cache: BaseCacheService;

  constructor(baseUrl: string, cache: BaseCacheService) {
    this.baseUrl = baseUrl;
    this.cache = cache;
  }

  private async fetchWithCache<T>(
    key: string,
    url: string,
    mapper: (data: unknown) => T,
    ttl: number,
  ): Promise<T> {
    const cached = await this.cache.get<T>(key);
    if (cached) return cached;

    const res = await fetch(url);
    if (res.status === 429) {
      const retryAfter = res.headers.get("retry-after");

      throw new Error(`Rate limited. Retry after ${retryAfter} seconds`);
    }
    if (!res.ok) {
      throw new Error(`Failed request: ${url}`);
    }

    const data = await res.json();
    const result = mapper(data);

    this.cache.set(key, result, ttl);

    return result;
  }

  async getBlock(hash: string) {
    return this.fetchWithCache<BlockchainBlock>(
      `block-${hash}`,
      `${this.baseUrl}/rawblock/${hash}`,
      toBlockchainBlock,
      CACHE_TTL.BLOCK,
    );
  }

  async getTransaction(hash: string) {
    return this.fetchWithCache<BlockchainTransaction>(
      `tx-${hash}`,
      `${this.baseUrl}/rawtx/${hash}`,
      toBlockchainTransaction,
      CACHE_TTL.TRANSACTION,
    );
  }

  async getAddress(address: string, maxTxs = 5) {
    const data = await this.fetchWithCache<BlockchainAddress>(
      `addr-${address}`,
      `${this.baseUrl}/rawaddr/${address}`,
      toBlockchainAddress,
      CACHE_TTL.ADDRESS,
    );

    return {
      ...data,
      txs: data.txs.slice(0, maxTxs),
    };
  }

  async getBlocksByDays(days: number): Promise<BlockchainDailyEnergyBlocks[]> {
    const results = [];
    const now = new Date();
    now.setUTCHours(0, 0, 0, 0);

    for (let i = 0; i < days; i++) {
      const timestamp = now.getTime() - i * 24 * 60 * 60 * 1000;
      const ttl = getBlocksByDayTTL(timestamp);
      const dayKey = new Date(timestamp).toISOString().split("T")[0];

      const data = await this.fetchWithCache(
        `blocks-${dayKey}`,
        `${this.baseUrl}/blocks/${timestamp}?format=json`,
        toBlocksByDay,
        ttl,
      );

      results.push({
        timestamp,
        blocks: data.blocks,
      });
    }

    return results;
  }

  async getDailyEnergy(
    days: number,
    maxBlocks = 5,
  ): Promise<BlockchainDailyEnergy[]> {
    const dayData = await this.getBlocksByDays(days);

    return Promise.all(
      dayData.map(async (day) => {
        const blocks = day.blocks.slice(0, maxBlocks);

        const fullBlocks = await Promise.all(
          blocks.map((b) => this.getBlock(b.hash)),
        );

        const totalEnergy = fullBlocks.reduce((sum, block) => {
          const txs = block.transaction ?? [];

          return sum + txs.reduce((txSum, tx) => txSum + tx.size, 0);
        }, 0);

        return {
          timestamp: day.timestamp,
          totalEnergy,
        };
      }),
    );
  }
}

import { BlockchainService } from "../blockchain/blockchainService";
import { EnergyService } from "../energy/energyService";
import { GraphQLContext } from "./types";
import { RedisCacheService } from "../cache/redisCache";
import { randomUUID } from "crypto";
import { createRequestLogger } from "../logger/logger";
import { CacheJobRunner } from "../jobRunner/cacheJobRunner/cacheJobRunner";
import { error } from "console";

export function buildContext(): GraphQLContext {
  const energyPerByte = Number(process.env.ENERGY_PER_BYTE) || 4.56;
  const baseUrl = process.env.BLOCKCHAIN_BASE_URL || "https://blockchain.info";

  const requestId = randomUUID();
  const logger = createRequestLogger(requestId);
  const redisUrl = process.env.REDIS_URL;
  let cache: RedisCacheService;

  if (redisUrl) {
    cache = new RedisCacheService(redisUrl);
  } else {
    throw error("REDIS_URL must be set");
  }

  logger.info("Request started");

  return {
    requestId,
    logger,
    jobRunner: new CacheJobRunner(cache),
    cache: cache,
    blockchainService: new BlockchainService(baseUrl, cache),
    energyService: new EnergyService(energyPerByte),
  };
}

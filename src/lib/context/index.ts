import { BlockchainService } from "../blockchain/blockchainService";
import { EnergyService } from "../energy/energyService";
import { GraphQLContext } from "./types";
import { RedisCacheService } from "../cache/redisCache";
import { randomUUID } from "crypto";
import { createRequestLogger } from "../logger/logger";
import { CacheJobRunner } from "../jobRunner/cacheJobRunner/cacheJobRunner";
import { createWalletEnergyHandler } from "../handler/walletEnergy";

let cache: RedisCacheService | null = null;
let jobRunner: CacheJobRunner | null = null;
let blockchainService: BlockchainService | null = null;
let energyService: EnergyService | null = null;

function getCache(): RedisCacheService {
  if (cache) return cache;

  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    throw new Error("REDIS_URL must be set");
  }

  cache = new RedisCacheService(redisUrl);
  return cache;
}

function getBlockchainService(): BlockchainService {
  if (blockchainService) return blockchainService;
  const baseUrl = process.env.BLOCKCHAIN_BASE_URL || "https://blockchain.info";
  blockchainService = new BlockchainService(baseUrl, getCache());
  return blockchainService;
}

function getEnergyService(): EnergyService {
  if (energyService) return energyService;
  const energyPerByte = Number(process.env.ENERGY_PER_BYTE) || 4.56;
  energyService = new EnergyService(energyPerByte);
  return energyService;
}

function getJobRunner(): CacheJobRunner {
  if (jobRunner) return jobRunner;
  jobRunner = new CacheJobRunner(getCache());
  jobRunner.register(
    "wallet-energy",
    createWalletEnergyHandler(getBlockchainService(), getEnergyService()),
  );
  return jobRunner;
}

export function buildContext(): GraphQLContext {
  const requestId = randomUUID();
  const logger = createRequestLogger(requestId);

  return {
    requestId,
    logger,
    jobRunner: getJobRunner(),
    cache: getCache(),
    blockchainService: getBlockchainService(),
    energyService: getEnergyService(),
  };
}

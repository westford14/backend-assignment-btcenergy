import { BlockchainService } from "../blockchain/blockchainService";
import { BaseCacheService } from "../cache/baseCache";
import { EnergyService } from "../energy/energyService";
import { Logger } from "pino";
import { BaseRunner } from "../jobRunner/baseRunner/baseRunner";

export type GraphQLContext = {
  requestId: string;
  logger: Logger;
  jobRunner: BaseRunner;
  cache: BaseCacheService;
  blockchainService: BlockchainService;
  energyService: EnergyService;
};

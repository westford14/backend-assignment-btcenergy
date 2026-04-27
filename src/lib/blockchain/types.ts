export type BlockchainTransaction = {
  hash: string;
  size: number;
};

export type BlockchainBlock = {
  hash: string;
  height: number;
  transaction: BlockchainTransaction[];
};

export type BlockchainAddress = {
  address: string;
  totalReceived?: number;
  totalSent?: number;
  finalBalance?: number;
  txs: BlockchainTransaction[];
};

export type BlockchainDailyBlock = {
  hash: string;
  height: number;
  time: number;
};

export type BlockchainDailyEnergyBlocks = {
  timestamp: number;
  blocks: BlockchainDailyBlock[];
};

export type BlockchainDailyEnergy = {
  timestamp: number;
  totalEnergy: number;
};

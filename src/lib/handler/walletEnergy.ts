import { BlockchainService } from "../blockchain/blockchainService";
import { EnergyService } from "../energy/energyService";
import { JobHandler } from "../jobRunner/baseRunner/types";
import { baseLogger } from "../logger/logger";

export function createWalletEnergyHandler(
  blockchainService: BlockchainService,
  energyService: EnergyService,
): JobHandler<{ address: string }, number> {
  return async ({ address: walletAddress }) => {
    const jobStart = Date.now();
    const logger = baseLogger.child({
      job: "wallet-energy",
      address: walletAddress,
    });

    logger.info("Wallet energy job started");

    const addressData = await blockchainService.getAddress(walletAddress);
    const txs = addressData.txs ?? [];

    let totalEnergy = 0;

    for (const [index, tx] of txs.entries()) {
      logger.debug(
        { index, txHash: tx.hash, size: tx.size },
        "Processing transaction",
      );
      totalEnergy += energyService.calculate(tx.size);
    }

    logger.info(
      { txCount: txs.length, totalEnergy, duration: Date.now() - jobStart },
      "Wallet energy job completed",
    );

    return totalEnergy;
  };
}

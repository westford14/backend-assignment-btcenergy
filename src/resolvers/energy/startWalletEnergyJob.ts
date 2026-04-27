import { JobStatus, MutationResolvers } from "../../generated/graphql";
import { GraphQLContext } from "../../lib/context/types";
import { GraphQLResolveInfo } from "@graphql-tools/utils";

export const startWalletEnergyJobResolver: MutationResolvers["startWalletEnergyJob"] =
  async (_, { address }, ctx: GraphQLContext, info: GraphQLResolveInfo) => {
    const start = Date.now();
    try {
      ctx.jobRunner.register<{ address: string }, number>(
        "wallet-energy",
        async ({ address: walletAddress }) => {
          const jobStart = Date.now();

          ctx.logger.info(
            { address: walletAddress },
            "Wallet energy job started",
          );

          const addressData =
            await ctx.blockchainService.getAddress(walletAddress);

          const txs = addressData.txs ?? [];

          ctx.logger.info(
            {
              txCount: txs.length,
              addressKeys: Object.keys(addressData),
            },
            "Fetched address data",
          );

          if (!Array.isArray(txs)) {
            ctx.logger.error({ txs }, "Invalid txs format (expected array)");
            throw new Error("Invalid transaction data from blockchain API");
          }

          let totalEnergy = 0;

          for (const [index, tx] of txs.entries()) {
            ctx.logger.debug(
              { index, txHash: tx.hash, size: tx.size },
              "Processing transaction",
            );

            const energy = ctx.energyService.calculate(tx.size);

            ctx.logger.debug(
              { txHash: tx.hash, energy },
              "Calculated transaction energy",
            );

            totalEnergy += energy;
          }

          ctx.logger.info(
            {
              address: walletAddress,
              txCount: txs.length,
              totalEnergy,
              duration: Date.now() - jobStart,
            },
            "Wallet energy job completed",
          );

          return totalEnergy;
        },
      );

      const jobId = await ctx.jobRunner.createJob(
        "wallet-energy",
        { address },
        1000 * 60 * 10,
      );

      const job = await ctx.jobRunner.getJob(jobId);

      ctx.logger.info(
        { field: info.fieldName, duration: Date.now() - start },
        "Resolver success",
      );

      return {
        requestId: jobId,
        status: job?.status ?? JobStatus.Pending,
      };
    } catch (err) {
      ctx.logger.error({ field: info.fieldName, error: err }, "Resolver error");
      throw err;
    }
  };

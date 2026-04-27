import { QueryResolvers } from "../../generated/graphql";
import { GraphQLContext } from "../../lib/context/types";
import { GraphQLResolveInfo } from "@graphql-tools/utils";
import { WalletEnergyJob } from "./types";

export const energyPerWalletResultResolver: QueryResolvers["energyPerWalletResult"] =
  async (_, { requestId }, ctx: GraphQLContext, info: GraphQLResolveInfo) => {
    const start = Date.now();
    try {
      const job = await ctx.cache.get<WalletEnergyJob>(`job:${requestId}`);

      ctx.logger.info(
        {
          field: info.fieldName,
          duration: Date.now() - start,
        },
        "Resolver success",
      );

      if (!job) {
        throw new Error("Job not found");
      }

      return {
        requestId,
        status: job.status,
        totalEnergy: job.result ?? null,
      };
    } catch (err) {
      ctx.logger.error(
        {
          field: info.fieldName,
          error: err,
        },
        "Resolver error",
      );
      throw err;
    }
  };

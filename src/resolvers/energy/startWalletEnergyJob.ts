import { JobStatus, MutationResolvers } from "../../generated/graphql";
import { GraphQLContext } from "../../lib/context/types";
import { GraphQLResolveInfo } from "@graphql-tools/utils";

export const startWalletEnergyJobResolver: MutationResolvers["startWalletEnergyJob"] =
  async (_, { address }, ctx: GraphQLContext, info: GraphQLResolveInfo) => {
    const start = Date.now();
    try {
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

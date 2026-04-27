import { GraphQLResolveInfo } from "graphql";
import { QueryResolvers } from "../../generated/graphql";
import { BlockchainDailyEnergy } from "../../lib/blockchain/types";
import { GraphQLContext } from "../../lib/context/types";

export const energyPerDayResolver: QueryResolvers["energyPerDay"] = async (
  _,
  { lastDays },
  ctx: GraphQLContext,
  info: GraphQLResolveInfo,
) => {
  const start = Date.now();
  try {
    const results = await ctx.blockchainService.getDailyEnergy(lastDays);

    ctx.logger.info(
      {
        field: info.fieldName,
        duration: Date.now() - start,
      },
      "Resolver success",
    );

    return results.map((day: BlockchainDailyEnergy) => ({
      date: new Date(day.timestamp).toISOString().split("T")[0],
      totalEnergy: ctx.energyService.calculate(day.totalEnergy),
    }));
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

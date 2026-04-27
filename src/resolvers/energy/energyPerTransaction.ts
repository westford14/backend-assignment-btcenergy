import { GraphQLResolveInfo } from "graphql";
import { QueryResolvers } from "../../generated/graphql";
import {
  BlockchainBlock,
  BlockchainTransaction,
} from "../../lib/blockchain/types";
import { GraphQLContext } from "../../lib/context/types";

export const energyPerTransactionResolver: QueryResolvers["energyPerTransaction"] =
  async (_, { blockHash }, ctx: GraphQLContext, info: GraphQLResolveInfo) => {
    const start = Date.now();
    try {
      const block: BlockchainBlock =
        await ctx.blockchainService.getBlock(blockHash);

      ctx.logger.info(
        {
          field: info.fieldName,
          duration: Date.now() - start,
        },
        "Resolver success",
      );

      return block.transaction.map((tx: BlockchainTransaction) => ({
        transactionHash: tx.hash,
        energy: ctx.energyService.calculate(tx.size),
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

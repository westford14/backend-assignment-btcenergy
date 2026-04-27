import { MutationResolvers, QueryResolvers } from "../generated/graphql";
import { energyPerTransactionResolver } from "./energy/energyPerTransaction";
import { energyPerDayResolver } from "./energy/energyPerDay";
import { startWalletEnergyJobResolver } from "./energy/startWalletEnergyJob";
import { energyPerWalletResultResolver } from "./energy/energyPerWalletResult";

const queryResolvers: QueryResolvers = {
  energyPerTransaction: energyPerTransactionResolver,
  energyPerDay: energyPerDayResolver,
  energyPerWalletResult: energyPerWalletResultResolver,
};

const mutationResolvers: MutationResolvers = {
  startWalletEnergyJob: startWalletEnergyJobResolver,
};

export default {
  Query: queryResolvers,
  Mutation: mutationResolvers,
};

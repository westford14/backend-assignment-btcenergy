import { makeExecutableSchema } from "@graphql-tools/schema";
import resolvers from "./resolvers";

const typeDefs = /* GraphQL */ `
  type Query {
    energyPerTransaction(blockHash: String!): [TransactionEnergy!]!
    energyPerDay(lastDays: Int!): [DailyEnergy!]!
    energyPerWalletResult(requestId: ID!): WalletEnergyResult!
  }

  type TransactionEnergy {
    transactionHash: String!
    energy: Float!
  }

  type DailyEnergy {
    date: String!
    totalEnergy: Float!
  }

  type Mutation {
    startWalletEnergyJob(address: String!): JobResponse!
  }

  type JobResponse {
    requestId: ID!
    status: JobStatus!
  }

  type WalletEnergyResult {
    requestId: ID!
    status: JobStatus!
    totalEnergy: Float
  }

  enum JobStatus {
    PENDING
    PROCESSING
    COMPLETED
    FAILED
  }
`;

export const schema = makeExecutableSchema({
  typeDefs,
  resolvers,
});

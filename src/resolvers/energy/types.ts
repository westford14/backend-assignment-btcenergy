import { JobStatus } from "../../generated/graphql";
import { GraphQLContext } from "../../lib/context/types";

export type WalletEnergyJob = {
  requestId: string;
  status:
    | JobStatus.Pending
    | JobStatus.Processing
    | JobStatus.Completed
    | JobStatus.Failed;
  result?: number;
};

export type JobHandler<TPayload, TResult> = (
  payload: TPayload,
  ctx: GraphQLContext,
) => Promise<TResult>;

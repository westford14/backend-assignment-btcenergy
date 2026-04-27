import { JobStatus } from "../../../generated/graphql";
import { GraphQLContext } from "../../context/types";

export type Job<TPayload = unknown, TResult = unknown> = {
  id: string;
  type: string;
  status: JobStatus;
  payload: TPayload;
  result?: TResult;
  error?: string;
  createdAt: number;
  updatedAt: number;
};

export type JobHandler<TPayload, TResult> = (
  payload: TPayload,
  ctx?: GraphQLContext,
) => Promise<TResult>;

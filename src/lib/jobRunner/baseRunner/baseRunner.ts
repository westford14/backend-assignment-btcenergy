import { Job, JobHandler } from "./types";

export abstract class BaseRunner {
  abstract register<TPayload, TResult>(
    type: string,
    handler: JobHandler<TPayload, TResult>,
  ): void;

  abstract createJob<TPayload>(
    type: string,
    payload: TPayload,
    ttl: number,
  ): Promise<string>;

  abstract getJob<TPayload = unknown, TResult = unknown>(
    id: string,
  ): Promise<Job<TPayload, TResult> | null>;

  abstract processJob(id: string): Promise<void>;

  abstract updateJob(id: string, updates: Partial<Job>): Promise<void>;
}

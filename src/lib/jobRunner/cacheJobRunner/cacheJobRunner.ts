import { randomUUID } from "crypto";
import { Job, JobHandler } from "../baseRunner/types";
import { BaseCacheService } from "../../cache/baseCache";
import { JobStatus } from "../../../generated/graphql";
import { BaseRunner } from "../baseRunner/baseRunner";

export class CacheJobRunner extends BaseRunner {
  private handlers = new Map<string, (payload: unknown) => Promise<unknown>>();

  constructor(private cache: BaseCacheService) {
    super();
  }

  register<TPayload, TResult>(
    type: string,
    handler: JobHandler<TPayload, TResult>,
  ) {
    this.handlers.set(type, (p) => handler(p as TPayload));
  }

  private getDedupKey(type: string, payload: unknown) {
    if (type === "wallet-energy") {
      return `dedupe:wallet:${(payload as { address: string }).address}`;
    }

    return null;
  }

  async createJob<TPayload>(
    type: string,
    payload: TPayload,
    ttl: number,
  ): Promise<string> {
    const dedupeKey = this.getDedupKey(type, payload);
    if (dedupeKey) {
      const existing = await this.cache.get<string>(dedupeKey);
      if (existing) {
        return existing;
      }
    }

    const id = randomUUID();

    const job: Job<TPayload> = {
      id,
      type,
      status: JobStatus.Pending,
      payload,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await this.cache.set(`job:${id}`, job, ttl);

    if (dedupeKey) {
      await this.cache.set(dedupeKey, id, ttl);
    }

    this.processJob(id).catch(console.error);

    return id;
  }

  async getJob<TPayload = unknown, TResult = unknown>(
    id: string,
  ): Promise<Job<TPayload, TResult> | null> {
    return this.cache.get<Job<TPayload, TResult>>(`job:${id}`) ?? null;
  }

  async processJob(id: string): Promise<void> {
    const job = await this.cache.get<Job>(`job:${id}`);
    if (!job) return;

    const handler = this.handlers.get(job.type);
    if (!handler) {
      await this.updateJob(id, {
        status: JobStatus.Failed,
        error: `No handler for type ${job.type}`,
      });
      return;
    }

    try {
      await this.updateJob(id, { status: JobStatus.Processing });

      const result = await handler(job.payload);

      await this.updateJob(id, {
        status: JobStatus.Completed,
        result,
      });
    } catch (err: unknown) {
      await this.updateJob(id, {
        status: JobStatus.Failed,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  async updateJob(id: string, updates: Partial<Job>): Promise<void> {
    const job = await this.cache.get<Job>(`job:${id}`);
    if (!job) return;

    const updated: Job = {
      ...job,
      ...updates,
      updatedAt: Date.now(),
    };

    await this.cache.set(`job:${id}`, updated, 600_000);
  }
}

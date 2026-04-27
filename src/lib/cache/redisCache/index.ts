import { createClient, RedisClientType } from "redis";
import { BaseCacheService } from "../baseCache";

export class RedisCacheService extends BaseCacheService {
  private client: RedisClientType;

  constructor(redisUrl: string) {
    super();

    this.client = createClient({ url: redisUrl });
    this.client.connect().catch(console.error);
  }

  async set<T>(key: string, value: T, ttl: number): Promise<void> {
    const serialized = JSON.stringify(value);

    await this.client.set(key, serialized, {
      PX: ttl,
    });
  }

  async get<T>(key: string): Promise<T | null> {
    const value = await this.client.get(key);
    if (!value) return null;

    return JSON.parse(value) as T;
  }

  async has(key: string): Promise<boolean> {
    return (await this.client.exists(key)) === 1;
  }

  async delete(key: string): Promise<void> {
    await this.client.del(key);
  }

  async clear(): Promise<void> {
    await this.client.flushDb();
  }
}

import { CacheEntry } from "./types";

export abstract class BaseCacheService {
  abstract set<T>(key: string, value: T, ttl: number): Promise<void>;

  abstract get<T>(key: string): Promise<T | null>;

  abstract has(key: string): Promise<boolean>;

  abstract delete(key: string): Promise<void>;

  abstract clear(): Promise<void> | void;

  protected isExpired(entry: CacheEntry<unknown>): boolean {
    return Date.now() > entry.expiresAt;
  }
}

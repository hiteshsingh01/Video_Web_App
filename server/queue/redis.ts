import Redis from "ioredis";
import { env } from "../config/env";

let redisClient: any = null;
let usingMock = false;

// Simple high-fidelity in-memory Mock Redis Client for fallback
class MockRedis {
  private store: Record<string, string> = {};
  private lists: Record<string, string[]> = {};
  private hashes: Record<string, Record<string, string>> = {};

  async get(key: string): Promise<string | null> {
    return this.store[key] || null;
  }

  async set(key: string, value: string, mode?: string, duration?: number): Promise<"OK"> {
    this.store[key] = value;
    return "OK";
  }

  async del(key: string): Promise<number> {
    const exists = this.store[key] ? 1 : 0;
    delete this.store[key];
    delete this.lists[key];
    delete this.hashes[key];
    return exists;
  }

  async rpush(key: string, ...values: string[]): Promise<number> {
    if (!this.lists[key]) {
      this.lists[key] = [];
    }
    this.lists[key].push(...values);
    return this.lists[key].length;
  }

  async lpop(key: string): Promise<string | null> {
    if (!this.lists[key] || this.lists[key].length === 0) {
      return null;
    }
    return this.lists[key].shift() || null;
  }

  async hset(key: string, field: string, value: string): Promise<number> {
    if (!this.hashes[key]) {
      this.hashes[key] = {};
    }
    const isNew = this.hashes[key][field] === undefined ? 1 : 0;
    this.hashes[key][field] = value;
    return isNew;
  }

  async hget(key: string, field: string): Promise<string | null> {
    if (!this.hashes[key]) return null;
    return this.hashes[key][field] || null;
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    return this.hashes[key] || {};
  }

  async hdel(key: string, field: string): Promise<number> {
    if (!this.hashes[key] || this.hashes[key][field] === undefined) return 0;
    delete this.hashes[key][field];
    return 1;
  }

  async ping(): Promise<"PONG"> {
    return "PONG";
  }

  on(event: string, callback: (...args: any[]) => void) {
    if (event === "connect") {
      setTimeout(() => callback(), 10);
    }
    return this;
  }
}

export function getRedisClient() {
  if (redisClient) return redisClient;

  if (env.REDIS_URL && env.REDIS_URL !== "redis://localhost:6379") {
    try {
      console.log(`[Redis] Connecting to ${env.REDIS_URL}...`);
      redisClient = new Redis(env.REDIS_URL, {
        maxRetriesPerRequest: 3,
        retryStrategy(times) {
          if (times > 3) {
            console.warn("[Redis] Failed to connect. Falling back to in-memory store.");
            usingMock = true;
            redisClient = new MockRedis();
            return null; // Stop retrying
          }
          return Math.min(times * 100, 2000);
        }
      });

      redisClient.on("error", (err: any) => {
        console.error("[Redis] Socket error:", err.message);
      });

      redisClient.on("connect", () => {
        console.log("[Redis] Connected successfully to Redis instance.");
      });
    } catch (e) {
      console.warn("[Redis] Initialization failed. Falling back to in-memory store.", e);
      usingMock = true;
      redisClient = new MockRedis();
    }
  } else {
    console.log("[Redis] Using in-memory fallback store (no non-default REDIS_URL provided).");
    usingMock = true;
    redisClient = new MockRedis();
  }

  return redisClient;
}

export const isUsingMockRedis = () => usingMock;

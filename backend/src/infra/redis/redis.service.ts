import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private connected = false;
  private readonly memoryFallback = new Map<string, { value: string; expiresAt?: number }>();

  async onModuleInit() {
    const url = process.env.REDIS_URL || 'redis://localhost:6379';
    try {
      this.client = new Redis(url, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        retryStrategy: () => null,
      });
      this.client.on('error', () => {
        this.connected = false;
      });
      await this.client.connect();
      await this.client.ping();
      this.connected = true;
      this.logger.log(`Connected to Redis at ${url}`);
    } catch {
      this.connected = false;
      this.logger.warn('Redis server not reachable; using in-memory cache fallback');
    }
  }

  async onModuleDestroy() {
    if (this.client && this.connected) {
      await this.client.quit().catch(() => {});
    }
  }

  isConnected() {
    return this.connected;
  }

  async getJson<T = any>(key: string): Promise<T | null> {
    if (this.connected && this.client) {
      const raw = await this.client.get(key).catch(() => null);
      return raw ? (JSON.parse(raw) as T) : null;
    }
    const entry = this.memoryFallback.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.memoryFallback.delete(key);
      return null;
    }
    return JSON.parse(entry.value) as T;
  }

  async setJson(key: string, value: unknown, ttlSeconds = 60): Promise<void> {
    const raw = JSON.stringify(value);
    if (this.connected && this.client) {
      await this.client.set(key, raw, 'EX', ttlSeconds).catch(() => {});
      return;
    }
    this.memoryFallback.set(key, {
      value: raw,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async del(key: string): Promise<void> {
    if (this.connected && this.client) {
      await this.client.del(key).catch(() => {});
    }
    this.memoryFallback.delete(key);
  }
}

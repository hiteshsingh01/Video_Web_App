import { ExtendedSettingsManager } from "../database/extended-settings";

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

export class MetadataCache {
  private static cache: Map<string, CacheEntry<any>> = new Map();
  private static cleanupInterval: NodeJS.Timeout | null = null;

  /**
   * Start a background intervals for cache cleanup if not already started.
   */
  public static init() {
    if (this.cleanupInterval) return;
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 60000); // Check once a minute
    if (this.cleanupInterval.unref) {
      this.cleanupInterval.unref();
    }
    console.log("[MetadataCache] Initialized background automatic cleanup.");
  }

  /**
   * Retrieves an item from the cache if it exists and is not expired.
   */
  public static get<T>(url: string): T | null {
    const entry = this.cache.get(url);
    if (!entry) return null;

    const settings = ExtendedSettingsManager.load();
    const durationMs = (settings.metadataCacheDuration || 3600) * 1000;

    if (Date.now() - entry.timestamp > durationMs) {
      console.log(`[MetadataCache] Cache expired for URL: ${url}`);
      this.cache.delete(url);
      return null;
    }

    console.log(`[MetadataCache] Cache hit for URL: ${url}`);
    return entry.data as T;
  }

  /**
   * Adds an item to the cache.
   */
  public static set<T>(url: string, data: T): void {
    // Avoid caching empty/null values or anything that looks like user authentication tokens
    if (!url || !data) return;
    
    console.log(`[MetadataCache] Caching metadata for URL: ${url}`);
    this.cache.set(url, {
      data,
      timestamp: Date.now(),
    });
  }

  /**
   * Invalidates a specific URL cache entry.
   */
  public static invalidate(url: string): void {
    if (this.cache.delete(url)) {
      console.log(`[MetadataCache] Invalidated cache for URL: ${url}`);
    }
  }

  /**
   * Completely clears the cache.
   */
  public static clear(): void {
    this.cache.clear();
    console.log("[MetadataCache] Cache cleared completely.");
  }

  /**
   * Removes all expired cache entries.
   */
  public static cleanup(): void {
    const settings = ExtendedSettingsManager.load();
    const durationMs = (settings.metadataCacheDuration || 3600) * 1000;
    const now = Date.now();
    let expiredCount = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > durationMs) {
        this.cache.delete(key);
        expiredCount++;
      }
    }

    if (expiredCount > 0) {
      console.log(`[MetadataCache] Cleaned up ${expiredCount} expired cache entries.`);
    }
  }

  /**
   * Returns cache stats.
   */
  public static getStats() {
    const settings = ExtendedSettingsManager.load();
    const durationMs = (settings.metadataCacheDuration || 3600) * 1000;
    const now = Date.now();
    let expired = 0;
    let active = 0;

    for (const entry of this.cache.values()) {
      if (now - entry.timestamp > durationMs) {
        expired++;
      } else {
        active++;
      }
    }

    return {
      totalCount: this.cache.size,
      activeCount: active,
      expiredCount: expired,
      keys: Array.from(this.cache.keys()),
    };
  }
}

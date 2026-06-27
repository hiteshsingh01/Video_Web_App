import { getRedisClient } from "./redis";
import { DownloadRepository } from "../database/download.repository";
import { DownloadWorker } from "../workers/download.worker";
import { SettingsRepository } from "../database/settings.repository";
import { ExtendedSettingsManager } from "../database/extended-settings";

export class QueueManager {
  private static QUEUE_KEY = "zarek:queue:downloads";

  /**
   * Appends a download job to the Redis queue.
   */
  static async addJob(downloadId: string): Promise<number> {
    const redis = getRedisClient();
    const length = await redis.rpush(this.QUEUE_KEY, downloadId);
    console.log(`[QueueManager] Appended Job ${downloadId} to Redis download queue. Current length: ${length}`);
    
    // Automatically trigger the worker system to process the new job
    this.processNextJobs();
    
    return length;
  }

  /**
   * Polls the next job from the Redis queue.
   */
  static async popJob(): Promise<string | null> {
    const redis = getRedisClient();
    return redis.lpop(this.QUEUE_KEY);
  }

  /**
   * Returns the entire array of download IDs in the Redis queue.
   */
  static async getQueueList(): Promise<string[]> {
    const redis = getRedisClient();
    return redis.lrange(this.QUEUE_KEY, 0, -1);
  }

  /**
   * Replaces the Redis queue list with a new array of download IDs.
   */
  static async setQueueList(list: string[]): Promise<void> {
    const redis = getRedisClient();
    await redis.del(this.QUEUE_KEY);
    if (list.length > 0) {
      await redis.rpush(this.QUEUE_KEY, ...list);
    }
  }

  /**
   * Move item up by 1 position in queue
   */
  static async moveUp(id: string): Promise<boolean> {
    const list = await this.getQueueList();
    const idx = list.indexOf(id);
    if (idx <= 0) return false; // Already at top or not found
    
    // Swap
    const temp = list[idx - 1];
    list[idx - 1] = list[idx];
    list[idx] = temp;
    
    await this.setQueueList(list);
    return true;
  }

  /**
   * Move item down by 1 position in queue
   */
  static async moveDown(id: string): Promise<boolean> {
    const list = await this.getQueueList();
    const idx = list.indexOf(id);
    if (idx === -1 || idx === list.length - 1) return false; // Already at bottom or not found
    
    // Swap
    const temp = list[idx + 1];
    list[idx + 1] = list[idx];
    list[idx] = temp;
    
    await this.setQueueList(list);
    return true;
  }

  /**
   * Move item to top of queue
   */
  static async moveToTop(id: string): Promise<boolean> {
    const list = await this.getQueueList();
    const idx = list.indexOf(id);
    if (idx <= 0) return false; // Already at top or not found
    
    list.splice(idx, 1);
    list.unshift(id);
    
    await this.setQueueList(list);
    return true;
  }

  /**
   * Move item to bottom of queue
   */
  static async moveToBottom(id: string): Promise<boolean> {
    const list = await this.getQueueList();
    const idx = list.indexOf(id);
    if (idx === -1 || idx === list.length - 1) return false; // Already at bottom or not found
    
    list.splice(idx, 1);
    list.push(id);
    
    await this.setQueueList(list);
    return true;
  }

  /**
   * Remove item from queue
   */
  static async removeFromQueue(id: string): Promise<boolean> {
    const list = await this.getQueueList();
    const filtered = list.filter(item => item !== id);
    if (filtered.length === list.length) return false;
    
    await this.setQueueList(filtered);
    return true;
  }

  /**
   * Clear all items in queue
   */
  static async clearQueue(): Promise<void> {
    const redis = getRedisClient();
    await redis.del(this.QUEUE_KEY);
  }

  /**
   * Triggers background processing of pending queue items based on active slot availability.
   */
  static async processNextJobs() {
    try {
      // Check if queue is paused globally
      const extended = ExtendedSettingsManager.load();
      if (extended.queuePaused) {
        console.log("[QueueManager] Queue is currently PAUSED. Postponing job dispatch.");
        return;
      }

      const activeDownloads = await DownloadRepository.findAllActive();
      const downloadingCount = activeDownloads.filter((d) => d.status === "downloading").length;

      // Get system-wide or default max parallel downloads (default to 3)
      let maxParallel = 3;
      if (activeDownloads.length > 0) {
        const settings = await SettingsRepository.findByUserId(activeDownloads[0].userId);
        if (settings) {
          maxParallel = settings.maxParallelDownloads;
        }
      }

      const availableSlots = maxParallel - downloadingCount;
      if (availableSlots <= 0) {
        console.log(`[QueueManager] Active downloader limit reached (${downloadingCount}/${maxParallel}). Postponing queue processing.`);
        return;
      }

      console.log(`[QueueManager] Processing queue. ${downloadingCount}/${maxParallel} active downloads. ${availableSlots} empty slot(s) available.`);

      for (let i = 0; i < availableSlots; i++) {
        // Pop job ID from Redis queue
        const nextId = await this.popJob();
        if (!nextId) {
          // If Redis queue is empty, check database for any "queued" items that might have missed queueing
          const dbQueued = await DownloadRepository.getNextQueued(1);
          if (dbQueued.length > 0) {
            const item = dbQueued[0];
            console.log(`[QueueManager] Recovered queued item ${item.id} from Database.`);
            await DownloadWorker.startJob(item.id);
          } else {
            break; // No more jobs in database or Redis
          }
        } else {
          console.log(`[QueueManager] Dispatched Job ${nextId} from Redis queue to Worker.`);
          await DownloadWorker.startJob(nextId);
        }
      }
    } catch (err: any) {
      console.error("[QueueManager] Error during queue processing:", err.message);
    }
  }


  /**
   * Synchronizes database status with actual queue state on startup.
   */
  static async syncOnStartup() {
    console.log("[QueueManager] Performing system synchronization on startup...");
    try {
      const settings = ExtendedSettingsManager.load();
      const active = await DownloadRepository.findAllActive();
      
      if (settings.crashRecoveryEnabled) {
        console.log("[QueueManager] Crash recovery is enabled. Restoring states...");
        // Reset any stuck states back to "queued" or "paused" on system startup
        for (const item of active) {
          if (item.status === "downloading" || item.status === "preparing" || item.status === "post_processing") {
            if (settings.resumeOnStartup) {
              console.log(`- Recovering and resuming download ${item.id} ("${item.title}"): Setting status to "queued"`);
              await DownloadRepository.update(item.id, { status: "queued", speed: 0, eta: 0 });
            } else {
              console.log(`- Recovering download ${item.id} ("${item.title}"): Setting status to "paused"`);
              await DownloadRepository.update(item.id, { status: "paused", speed: 0, eta: 0 });
            }
          }
        }
      }

      // Re-queue all pending items on startup
      const queuedItems = await DownloadRepository.getNextQueued(100);
      const redis = getRedisClient();
      await redis.del(this.QUEUE_KEY); // Clear any stale Redis state

      for (const item of queuedItems) {
        await redis.rpush(this.QUEUE_KEY, item.id);
      }
      console.log(`- Re-queued ${queuedItems.length} downloads into Redis.`);

      // Trigger workers
      this.processNextJobs();
    } catch (err: any) {
      console.error("[QueueManager] Synchronization failed:", err.message);
    }
  }
}

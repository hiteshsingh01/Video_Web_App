import { DownloadRepository } from "../database/download.repository";
import { YtDlpWrapper } from "./ytdlp.wrapper";
import { DownloadLogger } from "./download.logger";
import { QueueManager } from "../queue/queue.manager";
import { ExtendedSettingsManager } from "../database/extended-settings";
import { StorageService } from "../storage/storage.service";
import fs from "fs";
import path from "path";

export class DownloadHealthMonitor {
  private static intervalId: NodeJS.Timeout | null = null;
  private static lastCleanupTime: number = Date.now();

  /**
   * Starts the background health monitoring loop.
   */
  public static start() {
    if (this.intervalId) return;

    const settings = ExtendedSettingsManager.load();
    const intervalMs = (settings.healthMonitorInterval || 60) * 1000;

    console.log(`[HealthMonitor] Starting background health monitor with interval of ${settings.healthMonitorInterval || 60} seconds...`);
    
    this.intervalId = setInterval(async () => {
      try {
        await this.checkHealth();
      } catch (err: any) {
        console.error("[HealthMonitor] Error in health check loop:", err.message);
      }
    }, intervalMs);

    if (this.intervalId.unref) {
      this.intervalId.unref();
    }
  }

  /**
   * Stops the background health monitoring loop.
   */
  public static stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log("[HealthMonitor] Stopped background health monitor.");
    }
  }

  /**
   * Core check method to analyze downloads, processes, and perform recovery.
   */
  public static async checkHealth() {
    const settings = ExtendedSettingsManager.load();
    const active = await DownloadRepository.findAllActive();
    const now = Date.now();

    // 1. Check for stalled downloads or hung processes
    for (const item of active) {
      if (item.status === "downloading" || item.status === "preparing") {
        const lastUpdated = new Date(item.updatedAt).getTime();
        const stallThresholdMs = 2 * 60 * 1000; // 2 minutes with no progress/updates

        if (now - lastUpdated > stallThresholdMs) {
          console.warn(`[HealthMonitor] Stalled download detected: ${item.id} ("${item.title}") last updated ${(now - lastUpdated) / 1000}s ago.`);
          DownloadLogger.log(item.id, `[Health Monitor] WARNING: Download appears stalled (no progress updates for over 2 minutes). Attempting recovery...`);

          // Kill the stuck child process if any
          const killed = YtDlpWrapper.killProcess(item.id);
          if (killed) {
            DownloadLogger.log(item.id, `[Health Monitor] Forcefully killed hung yt-dlp child process.`);
          }

          // Decide on recovery
          if (settings.autoRecoverFailed) {
            // Update status back to queued to resume
            console.log(`[HealthMonitor] Re-queueing stalled download ${item.id} for auto-recovery...`);
            DownloadLogger.log(item.id, `[Health Monitor] Re-queueing download for resume/auto-recovery.`);
            await DownloadRepository.update(item.id, {
              status: "queued",
              speed: 0,
              eta: 0,
            });
            await QueueManager.addJob(item.id);
          } else {
            // Mark as error
            console.log(`[HealthMonitor] Failing stalled download ${item.id} as auto-recovery is disabled.`);
            DownloadLogger.log(item.id, `[Health Monitor] Marking download as failed (stalled, auto-recovery disabled).`);
            await DownloadRepository.update(item.id, {
              status: "error",
              error: "Download stalled: No progress updates received for over 2 minutes.",
              speed: 0,
              eta: 0,
            });
          }
        }
      }
    }

    // 2. Clear zombie child processes from memory if they are no longer in DB
    const activeDbIds = new Set(active.map(item => item.id));
    for (const [pId, child] of YtDlpWrapper.activeProcesses.entries()) {
      if (!activeDbIds.has(pId)) {
        console.warn(`[HealthMonitor] Found active process in memory for non-active download ID: ${pId}. Terminating...`);
        try {
          child.kill("SIGKILL");
        } catch (e: any) {
          console.error(`[HealthMonitor] Failed to kill zombie process ${pId}:`, e.message);
        }
        YtDlpWrapper.activeProcesses.delete(pId);
      }
    }

    // 3. Periodic automatic temporary file cleanup based on schedule
    await this.handlePeriodicTempCleanup(settings);
  }

  /**
   * Cleans up temporary files if schedule interval is reached.
   */
  private static async handlePeriodicTempCleanup(settings: any) {
    if (settings.autoCleanupSchedule === "never") return;

    let intervalMs = 24 * 3600 * 1000; // default 24h
    if (settings.autoCleanupSchedule === "12_hours") intervalMs = 12 * 3600 * 1000;
    else if (settings.autoCleanupSchedule === "7_days") intervalMs = 7 * 24 * 3600 * 1000;

    if (Date.now() - this.lastCleanupTime >= intervalMs) {
      console.log(`[HealthMonitor] Performing scheduled temporary file cleanup (${settings.autoCleanupSchedule})...`);
      try {
        await this.cleanTempFiles();
        this.lastCleanupTime = Date.now();
      } catch (err: any) {
        console.error("[HealthMonitor] Scheduled temp cleanup failed:", err.message);
      }
    }
  }

  /**
   * Runs actual filesystem cleanup for temporary files, partial files, thumbnails, and subtitles.
   */
  public static async cleanTempFiles(): Promise<{ deletedCount: number; freedBytes: number }> {
    const tempDir = StorageService.DIRS.TEMP;
    if (!fs.existsSync(tempDir)) {
      return { deletedCount: 0, freedBytes: 0 };
    }

    let deletedCount = 0;
    let freedBytes = 0;

    const files = fs.readdirSync(tempDir);
    const activeDownloads = await DownloadRepository.findAllActive();
    const activeIds = new Set(activeDownloads.map(d => d.id));

    for (const file of files) {
      const filePath = path.join(tempDir, file);
      
      // Safety check: Never delete a temp file belonging to an actively running/queued download!
      const isLockedByActive = Array.from(activeIds).some(id => file.startsWith(id));
      if (isLockedByActive) {
        continue;
      }

      try {
        const stat = fs.statSync(filePath);
        if (stat.isFile()) {
          freedBytes += stat.size;
          fs.unlinkSync(filePath);
          deletedCount++;
        }
      } catch (err: any) {
        console.warn(`[HealthMonitor] Failed to clean temp file ${file}:`, err.message);
      }
    }

    console.log(`[HealthMonitor] Cleanup completed. Deleted ${deletedCount} temporary file(s), freeing ${(freedBytes / (1024 * 1024)).toFixed(2)} MB.`);
    return { deletedCount, freedBytes };
  }
}

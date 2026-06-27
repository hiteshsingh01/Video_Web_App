import path from "path";
import fs from "fs";
import { DownloadRepository } from "../database/download.repository";
import { HistoryRepository } from "../database/history.repository";
import { YtDlpWrapper } from "../downloader/ytdlp.wrapper";
import { FfmpegWrapper } from "../downloader/ffmpeg.wrapper";
import { StorageService } from "../storage/storage.service";
import { WebSocketService } from "../websocket/websocket.service";
import { QueueManager } from "../queue/queue.manager";
import { DownloadLogger } from "../downloader/download.logger";
import { SettingsRepository } from "../database/settings.repository";
import { ExtendedSettingsManager } from "../database/extended-settings";
import { PlatformDetector } from "../downloader/platform.detector";

export class DownloadWorker {
  private static activeJobs: Map<string, boolean> = new Map();

  /**
   * Returns a list of active job IDs currently processing in-memory.
   */
  public static getActiveJobIds(): string[] {
    return Array.from(this.activeJobs.keys());
  }

  /**
   * Spawns a background worker thread to process a download job.
   */
  static async startJob(downloadId: string) {
    if (this.activeJobs.get(downloadId)) {
      console.log(`[Worker] Job ${downloadId} is already actively running.`);
      return;
    }

    this.activeJobs.set(downloadId, true);
    
    // Process asynchronously so we don't block the caller
    this.runJob(downloadId).catch((err) => {
      console.error(`[Worker] Uncaught error in Job ${downloadId}:`, err);
    }).finally(() => {
      this.activeJobs.delete(downloadId);
      // Trigger QueueManager to fetch next queued items
      QueueManager.processNextJobs();
    });
  }

  private static async runJob(id: string) {
    const item = await DownloadRepository.findById(id);
    if (!item) {
      console.warn(`[Worker] Cancelled job. Download record ${id} not found.`);
      DownloadLogger.log(id, "[System] Cancelled job: download record not found.");
      return;
    }

    console.log(`[Worker] Starting media download job: "${item.title}" (${item.url})`);
    
    // Detect platform
    const platformInfo = PlatformDetector.detect(item.url);

    // Log Download Start
    DownloadLogger.log(id, `[System] Download start initiated for URL: ${item.url}`);
    DownloadLogger.log(id, `[Platform] Detected Platform: ${platformInfo.displayName} | Content Type: ${platformInfo.contentType}`);
    DownloadLogger.log(id, `[Platform] Authentication Requirement: ${platformInfo.requiresAuthentication ? "YES" : "NO"}`);
    DownloadLogger.log(id, `[Config] Format: ${item.format}, Quality: ${item.quality}, Category: ${item.category}`);

    // 1. Update status to preparing
    let updated = await DownloadRepository.update(id, {
      status: "preparing",
      speed: 0,
      eta: 0,
      progress: 0,
    });
    WebSocketService.sendToUser(item.userId, "download_updated", updated);
    DownloadLogger.log(id, "[State] Status updated to PREPARING.");

    let lastDbWrite = 0;
    const DB_WRITE_THROTTLE_MS = 1500; // Update DB at most once every 1.5s to preserve database resources
    let lastLogProgress = -10; // Log progress every 10%

    try {
      // 2. Fetch or update live metadata if not already fetched
      let metadata = { 
        title: item.title, 
        author: item.author || "Unknown", 
        duration: item.duration || "0:00", 
        size: item.size || 0, 
        thumbnail: item.thumbnail || "" 
      };

      DownloadLogger.log(id, "[Metadata] Fetching real metadata from stream source...");
      try {
        const liveMeta = await YtDlpWrapper.getMetadata(item.url);
        metadata = {
          title: liveMeta.title,
          author: liveMeta.author,
          duration: liveMeta.duration,
          size: liveMeta.size,
          thumbnail: liveMeta.thumbnail,
        };
        
        await DownloadRepository.update(id, {
          title: metadata.title,
          author: metadata.author,
          duration: metadata.duration,
          size: metadata.size,
          thumbnail: metadata.thumbnail,
        });
        
        DownloadLogger.log(id, `[Metadata] Successfully retrieved: "${metadata.title}" by "${metadata.author}" (${metadata.duration})`);
      } catch (metaErr: any) {
        DownloadLogger.log(id, `[Warning] Metadata pre-fetch failed: ${metaErr.message}. Proceeding with default values.`);
        console.warn("[Worker] Could not pre-fetch metadata:", metaErr.message);
      }

      // Check pause / cancel after metadata fetch
      const postMetaItem = await DownloadRepository.findById(id);
      if (!postMetaItem || postMetaItem.status === "paused") {
        console.log(`[Worker] Job ${id} was paused/cancelled during metadata fetch.`);
        return;
      }

      // 3. Update status to downloading
      updated = await DownloadRepository.update(id, {
        status: "downloading",
      });
      WebSocketService.sendToUser(item.userId, "download_updated", updated);
      DownloadLogger.log(id, "[State] Status updated to DOWNLOADING.");

      // 4. Resolve speed limit throttling
      let speedLimit = 0;
      try {
        const settings = await SettingsRepository.findByUserId(item.userId);
        if (settings && settings.speedLimit > 0) {
          speedLimit = settings.speedLimit;
        }
      } catch (e: any) {
        console.warn(`[Worker] Failed to query user speed settings for ${id}:`, e.message);
      }

      // 5. Initiate Stream Download with Smart Retry loop
      const isAudioOnly = ["mp3", "m4a", "wav", "flac"].includes(item.format);
      const dlFormat = isAudioOnly ? "mp4" : item.format; // Download as video first if transcode is needed
      
      const extendedSettings = ExtendedSettingsManager.load();
      const maxRetries = extendedSettings.retryCount;
      const baseDelay = extendedSettings.retryDelay;

      let attempt = 0;
      let rawFilePath = "";

      while (attempt <= maxRetries) {
        try {
          // Verify active status before each download start or retry
          const current = await DownloadRepository.findById(id);
          if (!current || current.status === "paused") {
            console.log(`[Worker] Job ${id} has been paused or cancelled. Exiting retry loop.`);
            return;
          }

          rawFilePath = await YtDlpWrapper.downloadStream(
            id,
            item.url,
            dlFormat,
            item.quality,
            async (progress, speed, eta) => {
              const now = Date.now();
              const downloadedBytes = (progress / 100) * (metadata.size || 48000000);

              // Full rate WebSocket push for real-time progress fluidity
              WebSocketService.sendToUser(item.userId, "download_progress", {
                id,
                progress,
                speed,
                eta,
                downloaded: downloadedBytes,
              });

              // Log progress periodically to avoid massive files
              if (progress - lastLogProgress >= 10 || progress === 100) {
                lastLogProgress = Math.floor(progress);
                const speedMbps = (speed / (1024 * 1024)).toFixed(2);
                DownloadLogger.log(id, `[Progress] Downloaded: ${progress.toFixed(1)}% | Speed: ${speedMbps} MB/s | ETA: ${eta}s`);
              }

              // Throttled Database writes to protect connection pools
              if (now - lastDbWrite > DB_WRITE_THROTTLE_MS) {
                lastDbWrite = now;
                await DownloadRepository.update(id, {
                  progress,
                  speed,
                  eta,
                  downloaded: downloadedBytes,
                });
              }
            },
            speedLimit
          );
          break; // Successfully downloaded raw file, break out of retry loop
        } catch (err: any) {
          attempt++;
          const isFatal = err.message.includes("Invalid URL") || 
                          err.message.includes("Private Video") || 
                          err.message.includes("Age Restricted") || 
                          err.message.includes("Geo Restricted") || 
                          err.message.includes("Deleted Video") || 
                          err.message.includes("Live Stream");
          
          if (attempt > maxRetries || isFatal) {
            throw err; // Out of retries or a permanent fatal failure
          }

          const delay = baseDelay * Math.pow(2, attempt - 1);
          DownloadLogger.log(id, `[Retry] Temporary interruption: "${err.message}". Re-trying (attempt ${attempt}/${maxRetries}) in ${(delay / 1000).toFixed(1)}s...`);
          console.log(`[Worker] Job ${id} failed: "${err.message}". Retrying in ${delay}ms...`);
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }

      // 6. Handle Post-Processing
      updated = await DownloadRepository.update(id, {
        status: "post_processing",
        speed: 0,
        eta: 0,
        progress: 100,
      });
      WebSocketService.sendToUser(item.userId, "download_updated", updated);
      DownloadLogger.log(id, "[State] Status updated to POST_PROCESSING.");

      // Resolve final target paths and collision policies
      const policy = extendedSettings.fileCollisionPolicy; // "skip" | "overwrite" | "rename"
      const safeTitle = metadata.title.replace(/[^a-z0-9]/gi, "_").toLowerCase();
      let targetFilename = `${safeTitle}.${item.format}`;
      const targetDir = isAudioOnly ? StorageService.DIRS.AUDIO : StorageService.DIRS.VIDEO;
      let finalFilePath = path.join(targetDir, targetFilename);

      let proceedWithFileProcessing = true;

      if (fs.existsSync(finalFilePath)) {
        DownloadLogger.log(id, `[Collision] Target file already exists: "${targetFilename}". Action policy: ${policy.toUpperCase()}`);
        if (policy === "skip") {
          DownloadLogger.log(id, `[Collision] Skipping further processing. Linking existing file.`);
          const stat = fs.statSync(finalFilePath);
          metadata.size = stat.size;
          proceedWithFileProcessing = false;
        } else if (policy === "overwrite") {
          DownloadLogger.log(id, `[Collision] Overwriting existing file.`);
          try {
            fs.unlinkSync(finalFilePath);
          } catch (e: any) {
            console.warn(`[Worker] Overwrite unlink failed:`, e.message);
          }
        } else {
          // Rename automatically (Append counter)
          let counter = 1;
          while (true) {
            targetFilename = `${safeTitle}_${counter}.${item.format}`;
            finalFilePath = path.join(targetDir, targetFilename);
            if (!fs.existsSync(finalFilePath)) {
              break;
            }
            counter++;
          }
          DownloadLogger.log(id, `[Collision] Renamed automatically to: "${targetFilename}"`);
        }
      }

      if (proceedWithFileProcessing) {
        if (isAudioOnly) {
          DownloadLogger.log(id, `[FFmpeg] Commencing audio transcoding to ${item.format} format...`);
          await FfmpegWrapper.extractAudio(id, rawFilePath, finalFilePath);
          DownloadLogger.log(id, `[FFmpeg] Audio transcoding completed successfully.`);
        } else {
          DownloadLogger.log(id, `[Storage] Saving final video to persistent media storage...`);
          if (fs.existsSync(rawFilePath)) {
            await fs.promises.rename(rawFilePath, finalFilePath);
          } else {
            if (!fs.existsSync(finalFilePath)) {
              throw new Error(`Output file not found at expected paths.`);
            }
          }
          DownloadLogger.log(id, `[Storage] Saved successfully to: ${path.basename(finalFilePath)}`);
        }
      }

      // Clean up raw temporary file if needed
      if (isAudioOnly || !proceedWithFileProcessing) {
        try {
          if (fs.existsSync(rawFilePath)) {
            await StorageService.deleteFile(rawFilePath);
            DownloadLogger.log(id, `[Cleanup] Deleted raw temporary file: ${path.basename(rawFilePath)}`);
          }
        } catch (cleanupErr: any) {
          DownloadLogger.log(id, `[Warning] Failed to delete raw temporary file: ${cleanupErr.message}`);
        }
      }

      // Check if user paused or cancelled after transcoding completes
      const postProcessItem = await DownloadRepository.findById(id);
      if (!postProcessItem || postProcessItem.status === "paused") {
        console.log(`[Worker] Job ${id} was paused/cancelled right before database finalization.`);
        return;
      }

      // 7. Transfer to History Logs table on success
      DownloadLogger.log(id, "[Completion] Finalizing database transaction and saving to history logs...");
      const historyItem = await HistoryRepository.create({
        userId: item.userId,
        url: item.url,
        title: metadata.title,
        thumbnail: metadata.thumbnail,
        duration: metadata.duration,
        size: metadata.size || 48000000,
        format: item.format,
        quality: item.quality,
        status: "completed",
        category: item.category,
        site: item.site,
        author: metadata.author,
        filePath: finalFilePath,
      });

      // Log Completion Success
      DownloadLogger.log(id, `[Success] Download job completed in full. Media saved to: ${finalFilePath}`);

      // Delete active download record
      await DownloadRepository.delete(id);

      // Trigger scheduler queue chaining if there are any chained schedules
      try {
        const { ScheduleManager } = await import("../queue/schedule.manager");
        await ScheduleManager.triggerChainedDownload(id);
      } catch (schErr: any) {
        console.warn(`[Worker] Failed to trigger chained schedules:`, schErr.message);
      }

      // Notify clients
      WebSocketService.sendToUser(item.userId, "download_completed", {
        activeId: id,
        historyItem,
      });

      console.log(`[Worker] Successfully completed job: "${metadata.title}"`);

    } catch (err: any) {
      // Check if item was paused or cancelled intentionally
      const currentItem = await DownloadRepository.findById(id);
      
      if (!currentItem) {
        // Item was cancelled and deleted from active downloads!
        console.log(`[Worker] Job ${id} was cancelled and deleted from queue.`);
        return;
      }

      if (currentItem.status === "paused") {
        // Item was paused intentionally!
        console.log(`[Worker] Job ${id} was paused intentionally. Exiting gracefully.`);
        DownloadLogger.log(id, `[State] Download was paused by user.`);
        return;
      }

      console.error(`[Worker] Job ${id} failed:`, err.message);
      DownloadLogger.log(id, `[Error] Download execution failed: ${err.message}`);

      // Save to history logs as a failed item
      const failedItem = await HistoryRepository.create({
        userId: item.userId,
        url: item.url,
        title: item.title,
        thumbnail: item.thumbnail,
        duration: item.duration,
        size: item.size,
        format: item.format,
        quality: item.quality,
        status: "failed",
        error: err.message || "An error occurred during download processing.",
        category: item.category,
        site: item.site,
        author: item.author,
      });

      // Delete active download record
      await DownloadRepository.delete(id);

      // Notify clients
      WebSocketService.sendToUser(item.userId, "download_failed", {
        activeId: id,
        failedItem,
      });
    }
  }
}

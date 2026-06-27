import { Router, Request, Response, NextFunction } from "express";
import fs from "fs";
import path from "path";
import { BinaryManager } from "../downloader/binary.manager";
import { authenticate } from "../auth/auth.middleware";
import { isDbConnected, checkDbConnection } from "../database/client";
import { isUsingMockRedis } from "../queue/redis";
import { WebSocketService } from "../websocket/websocket.service";
import { DownloadRepository } from "../database/download.repository";
import { DownloadWorker } from "../workers/download.worker";
import { MetadataCache } from "../downloader/metadata.cache";
import { ExtendedSettingsManager } from "../database/extended-settings";
import { DownloadHealthMonitor } from "../downloader/health.monitor";
import { StorageService } from "../storage/storage.service";
import { UpdateManager } from "../downloader/update.manager";
import { VersionManager } from "../downloader/version.manager";
import { ReleaseMetadataManager } from "../downloader/release-metadata.manager";

const router = Router();

// Require user authentication
router.use(authenticate);

/**
 * Helper to calculate count and size of files in a directory.
 */
function getFolderStats(dirPath: string): { fileCount: number; totalBytes: number; formattedSize: string } {
  try {
    if (!fs.existsSync(dirPath)) {
      return { fileCount: 0, totalBytes: 0, formattedSize: "0.00 MB" };
    }
    const files = fs.readdirSync(dirPath);
    let fileCount = 0;
    let totalBytes = 0;

    for (const file of files) {
      const filePath = path.join(dirPath, file);
      const stat = fs.statSync(filePath);
      if (stat.isFile()) {
        fileCount++;
        totalBytes += stat.size;
      }
    }

    const mb = totalBytes / (1024 * 1024);
    return {
      fileCount,
      totalBytes,
      formattedSize: `${mb.toFixed(2)} MB`,
    };
  } catch (err) {
    return { fileCount: 0, totalBytes: 0, formattedSize: "0.00 MB" };
  }
}

/**
 * GET /api/system/binaries
 * Returns the capability and version status of yt-dlp, ffmpeg, and ffprobe
 */
router.get("/binaries", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = await BinaryManager.getStatus();
    res.json(status);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/system/binaries/update
 * Downloads or updates local platform-specific binaries
 */
router.post("/binaries/update", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const force = req.body.force === true;
    console.log(`[SystemRoutes] Manual trigger of binary update. Force: ${force}`);
    await BinaryManager.downloadAll(force);
    const status = await BinaryManager.getStatus();
    res.json({
      success: true,
      message: "System binaries downloaded and verified successfully.",
      status,
    });
  } catch (error: any) {
    next(error);
  }
});

/**
 * GET /api/system/diagnostics
 * Computes and aggregates real-time health metrics for the entire application stack.
 */
router.get("/diagnostics", async (req: Request, res: Response, next: NextFunction) => {
  try {
    // 1. Get binary status
    const binaryStatus = await BinaryManager.getStatus();

    // 2. Verify Database Connection
    const dbOnline = await checkDbConnection();

    // 3. Redis Status
    const redisMocked = isUsingMockRedis();

    // 4. WebSocket stats
    const wsStats = WebSocketService.getStats();

    // 5. Metadata Cache stats
    const cacheStats = MetadataCache.getStats();

    // 6. Temporary Folder stats
    const tempStats = getFolderStats(StorageService.DIRS.TEMP);

    // 7. Active worker jobs
    const activeJobIds = DownloadWorker.getActiveJobIds();

    // 8. DB Downloads Breakdown
    const activeDownloads = await DownloadRepository.findAllActive();
    const runningCount = activeDownloads.filter(d => d.status === "downloading").length;
    const preparingCount = activeDownloads.filter(d => d.status === "preparing").length;
    const pendingCount = activeDownloads.filter(d => d.status === "queued").length;
    const pausedCount = activeDownloads.filter(d => d.status === "paused").length;
    const errorCount = activeDownloads.filter(d => d.status === "error").length;

    // 9. Extended Settings
    const settings = ExtendedSettingsManager.load();
    const updateCheck = await UpdateManager.checkForUpdates();

    res.json({
      timestamp: new Date().toISOString(),
      application: {
        version: VersionManager.APP_VERSION,
        latestVersion: updateCheck.application.latest,
        updateAvailable: updateCheck.application.updateAvailable,
        databaseSchemaVersion: VersionManager.DB_SCHEMA_VERSION,
        apiVersion: VersionManager.API_VERSION,
        lastUpdateCheck: updateCheck.lastCheck,
      },
      binaries: {
        ytDlp: {
          exists: binaryStatus.binaries.ytdlp.exists,
          version: binaryStatus.binaries.ytdlp.version || "Unknown",
          latestVersion: updateCheck.ytdlp.latest,
          updateAvailable: updateCheck.ytdlp.updateAvailable,
          source: binaryStatus.binaries.ytdlp.source,
        },
        ffmpeg: {
          exists: binaryStatus.binaries.ffmpeg.exists,
          version: binaryStatus.binaries.ffmpeg.version || "Unknown",
          latestVersion: updateCheck.ffmpeg.latest,
          updateAvailable: updateCheck.ffmpeg.updateAvailable,
          source: binaryStatus.binaries.ffmpeg.source,
        },
        ffprobe: {
          exists: binaryStatus.binaries.ffprobe.exists,
          version: binaryStatus.binaries.ffprobe.version || "Unknown",
          source: binaryStatus.binaries.ffprobe.source,
        },
        isFullyCapable: binaryStatus.isFullyCapable,
      },
      database: {
        status: dbOnline ? "connected" : "fallback_memory",
        isRealDatabase: isDbConnected(),
      },
      redis: {
        status: redisMocked ? "fallback_mock" : "connected",
        isRealRedis: !redisMocked,
      },
      websocket: {
        status: wsStats.initialized ? "active" : "offline",
        activeUsers: wsStats.activeUsers,
        totalConnections: wsStats.totalConnections,
      },
      cache: {
        totalItems: cacheStats.totalCount,
        activeItems: cacheStats.activeCount,
        expiredItems: cacheStats.expiredCount,
      },
      temporaryStorage: {
        fileCount: tempStats.fileCount,
        totalBytes: tempStats.totalBytes,
        formattedSize: tempStats.formattedSize,
      },
      workers: {
        activeCount: activeJobIds.length,
        activeJobIds,
      },
      downloadsBreakdown: {
        totalActive: activeDownloads.length,
        running: runningCount,
        preparing: preparingCount,
        pending: pendingCount,
        paused: pausedCount,
        failed: errorCount,
      },
      browserIntegration: {
        selectedBrowser: settings.selectedBrowser,
        selectedProfile: settings.selectedProfile,
        browserAuthEnabled: settings.browserAuthEnabled,
        sessionStatus: settings.browserSessionStatus,
        lastVerification: settings.lastBrowserVerification || "Never",
      }
    });
  } catch (error: any) {
    next(error);
  }
});

/**
 * POST /api/system/cleanup
 * Manually triggers a complete cleanup of safe (unlocked) temporary media files.
 */
router.post("/cleanup", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const stats = await DownloadHealthMonitor.cleanTempFiles();
    res.json({
      success: true,
      message: `Temporary folder cleanup executed successfully.`,
      deletedCount: stats.deletedCount,
      freedBytes: stats.freedBytes,
      formattedFreedSize: `${(stats.freedBytes / (1024 * 1024)).toFixed(2)} MB`,
    });
  } catch (error: any) {
    next(error);
  }
});

/**
 * POST /api/system/cache/clear
 * Clears the metadata cache.
 */
router.post("/cache/clear", async (req: Request, res: Response, next: NextFunction) => {
  try {
    MetadataCache.clear();
    res.json({
      success: true,
      message: "In-memory metadata cache cleared successfully.",
    });
  } catch (error: any) {
    next(error);
  }
});

/**
 * GET /api/system/about
 * Returns details about the application version, build date, license, and changelog.
 */
router.get("/about", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const buildInfo = ReleaseMetadataManager.getBuildInfo();
    const versions = await VersionManager.getVersions();
    
    let changelog = "";
    const changelogPath = path.resolve(process.cwd(), "release", "CHANGELOG.md");
    if (fs.existsSync(changelogPath)) {
      changelog = fs.readFileSync(changelogPath, "utf8");
    }

    res.json({
      name: "Midea Downloader",
      version: buildInfo.version,
      buildDate: buildInfo.buildDate,
      gitCommit: buildInfo.gitCommit,
      environment: buildInfo.environment,
      platform: buildInfo.platform,
      ytdlpVersion: versions.ytdlp,
      ffmpegVersion: versions.ffmpeg,
      license: "Enterprise Proprietary License (MIT-Derivative)",
      copyright: `Copyright © ${new Date().getFullYear()} Midea Group. All Rights Reserved.`,
      website: "https://midea-downloader.local",
      changelog
    });
  } catch (error) {
    next(error);
  }
});

export const systemRouter = router;
export default systemRouter;

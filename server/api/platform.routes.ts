import { Router, Request, Response, NextFunction } from "express";
import { PlatformDetector } from "../downloader/platform.detector";
import { YtDlpWrapper } from "../downloader/ytdlp.wrapper";
import { authenticate } from "../auth/auth.middleware";
import { AppError, ErrorCode } from "../utils/errors";

const router = Router();

// Protect endpoints using authentication middleware
router.use(authenticate);

/**
 * POST /api/platform/detect
 * Detects the platform and content type of the provided URL.
 */
router.post("/detect", (req: Request, res: Response, next: NextFunction) => {
  try {
    const { url } = req.body;
    if (!url) {
      throw new AppError(ErrorCode.DOWNLOAD_INVALID_URL, "URL is required for platform detection.", 400);
    }

    const info = PlatformDetector.detect(url);
    res.json(info);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/platform/metadata
 * Retrieves detailed metadata or flat playlist/channel entries.
 */
router.post("/metadata", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { url, isPlaylistOrChannel } = req.body;
    if (!url) {
      throw new AppError(ErrorCode.DOWNLOAD_INVALID_URL, "URL is required for metadata extraction.", 400);
    }

    console.log(`[PlatformAPI] Fetching metadata for ${url} (isPlaylistOrChannel=${isPlaylistOrChannel})`);

    const detection = PlatformDetector.detect(url);

    if (isPlaylistOrChannel || detection.contentType === "Playlist" || detection.contentType === "Channel") {
      const flatData = await YtDlpWrapper.getFlatPlaylistMetadata(url);
      return res.json({
        isPlaylist: true,
        ...flatData,
        platformInfo: detection
      });
    }

    // Single item metadata
    const meta = await YtDlpWrapper.getMetadata(url);
    res.json({
      isPlaylist: false,
      ...meta,
      platformInfo: detection
    });
  } catch (error: any) {
    console.error("[PlatformAPI] Metadata extraction failed:", error.message);
    res.status(400).json({
      success: false,
      code: "METADATA_EXTRACTION_FAILED",
      error: error.message || "Failed to extract metadata from the specified platform."
    });
  }
});

/**
 * GET /api/platform/capabilities
 * Returns the capabilities registry of all supported platforms.
 */
router.get("/capabilities", (req: Request, res: Response) => {
  const capabilities = {
    youtube: {
      displayName: "YouTube",
      features: {
        video: true,
        audio: true,
        subtitles: true,
        chapters: true,
        playlists: true,
        channels: true,
        thumbnails: true
      },
      badges: ["Videos", "Shorts", "Playlists", "Channels"]
    },
    vimeo: {
      displayName: "Vimeo",
      features: {
        video: true,
        audio: true,
        subtitles: false,
        chapters: false,
        playlists: true,
        channels: true,
        thumbnails: true
      },
      badges: ["Videos", "Albums"]
    },
    tiktok: {
      displayName: "TikTok",
      features: {
        video: true,
        audio: true,
        subtitles: false,
        chapters: false,
        playlists: false,
        channels: false,
        thumbnails: true
      },
      badges: ["Videos", "Original Audio"]
    },
    instagram: {
      displayName: "Instagram",
      features: {
        video: true,
        audio: false,
        subtitles: false,
        chapters: false,
        playlists: false,
        channels: false,
        thumbnails: true
      },
      badges: ["Reels", "Posts", "IGTV"]
    },
    facebook: {
      displayName: "Facebook",
      features: {
        video: true,
        audio: true,
        subtitles: false,
        chapters: false,
        playlists: false,
        channels: false,
        thumbnails: true
      },
      badges: ["Videos", "Live Recording"]
    },
    twitter: {
      displayName: "X (Twitter)",
      features: {
        video: true,
        audio: false,
        subtitles: false,
        chapters: false,
        playlists: false,
        channels: false,
        thumbnails: true
      },
      badges: ["Videos", "GIFs"]
    },
    reddit: {
      displayName: "Reddit",
      features: {
        video: true,
        audio: true,
        subtitles: false,
        chapters: false,
        playlists: false,
        channels: false,
        thumbnails: true
      },
      badges: ["Subreddit Video", "Embedded"]
    },
    soundcloud: {
      displayName: "SoundCloud",
      features: {
        video: false,
        audio: true,
        subtitles: false,
        chapters: false,
        playlists: true,
        channels: false,
        thumbnails: true
      },
      badges: ["Tracks", "Playlists"]
    },
    twitch: {
      displayName: "Twitch",
      features: {
        video: true,
        audio: true,
        subtitles: false,
        chapters: false,
        playlists: false,
        channels: false,
        thumbnails: true
      },
      badges: ["VODs", "Clips"]
    },
    dailymotion: {
      displayName: "Dailymotion",
      features: {
        video: true,
        audio: true,
        subtitles: false,
        chapters: false,
        playlists: true,
        channels: false,
        thumbnails: true
      },
      badges: ["Videos", "Playlists"]
    },
    bilibili: {
      displayName: "Bilibili",
      features: {
        video: true,
        audio: true,
        subtitles: false,
        chapters: false,
        playlists: false,
        channels: false,
        thumbnails: true
      },
      badges: ["Videos", "Animes"]
    },
    pinterest: {
      displayName: "Pinterest",
      features: {
        video: true,
        audio: false,
        subtitles: false,
        chapters: false,
        playlists: false,
        channels: false,
        thumbnails: true
      },
      badges: ["Pins"]
    },
    threads: {
      displayName: "Threads",
      features: {
        video: true,
        audio: false,
        subtitles: false,
        chapters: false,
        playlists: false,
        channels: false,
        thumbnails: true
      },
      badges: ["Video Posts"]
    }
  };

  res.json(capabilities);
});

export const platformRouter = router;
export default platformRouter;

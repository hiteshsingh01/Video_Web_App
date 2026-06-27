import { URL } from "url";

export interface PlatformInfo {
  platform: string;
  displayName: string;
  contentType: string;
  url: string;
  requiresAuthentication: boolean;
  supportsPlaylist: boolean;
  supportsAudio: boolean;
  supportsVideo: boolean;
  supportsMetadata: boolean;
  isSupported: boolean;
}

export class PlatformDetector {
  /**
   * Validates if the given string is a valid URL.
   */
  public static isValidUrl(urlStr: string): boolean {
    try {
      new URL(urlStr);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Detects platform and returns structured platform information.
   */
  public static detect(urlStr: string): PlatformInfo {
    const cleanUrl = urlStr.trim();
    if (!this.isValidUrl(cleanUrl)) {
      return {
        platform: "invalid",
        displayName: "Invalid URL",
        contentType: "unknown",
        url: cleanUrl,
        requiresAuthentication: false,
        supportsPlaylist: false,
        supportsAudio: false,
        supportsVideo: false,
        supportsMetadata: false,
        isSupported: false,
      };
    }

    try {
      const parsed = new URL(cleanUrl);
      const host = parsed.hostname.toLowerCase();
      const path = parsed.pathname.toLowerCase();

      // YouTube Detection
      if (host.includes("youtube.com") || host.includes("youtu.be")) {
        const isShort = path.includes("/shorts");
        const isPlaylist = path.includes("/playlist") || parsed.searchParams.has("list");
        const isChannel = path.includes("/channel/") || path.includes("/c/") || path.includes("/user/") || path.startsWith("/@");

        let contentType = "Video";
        if (isShort) contentType = "Short";
        else if (isPlaylist) contentType = "Playlist";
        else if (isChannel) contentType = "Channel";

        return {
          platform: "youtube",
          displayName: "YouTube",
          contentType,
          url: cleanUrl,
          requiresAuthentication: false, // true for age-restricted or private, checked dynamically
          supportsPlaylist: true,
          supportsAudio: true,
          supportsVideo: true,
          supportsMetadata: true,
          isSupported: true,
        };
      }

      // Vimeo Detection
      if (host.includes("vimeo.com")) {
        const isPlaylist = path.includes("/showcase/") || path.includes("/album/");
        const isChannel = path.includes("/channels/");
        return {
          platform: "vimeo",
          displayName: "Vimeo",
          contentType: isPlaylist ? "Playlist" : isChannel ? "Channel" : "Video",
          url: cleanUrl,
          requiresAuthentication: false,
          supportsPlaylist: isPlaylist,
          supportsAudio: true,
          supportsVideo: true,
          supportsMetadata: true,
          isSupported: true,
        };
      }

      // TikTok Detection
      if (host.includes("tiktok.com")) {
        return {
          platform: "tiktok",
          displayName: "TikTok",
          contentType: "Video",
          url: cleanUrl,
          requiresAuthentication: false, // sometimes triggers captcha/auth, but works generally
          supportsPlaylist: false,
          supportsAudio: true,
          supportsVideo: true,
          supportsMetadata: true,
          isSupported: true,
        };
      }

      // Instagram Detection
      if (host.includes("instagram.com")) {
        let contentType = "Post";
        if (path.includes("/reel/")) contentType = "Reel";
        else if (path.includes("/tv/")) contentType = "Video";
        else if (path.includes("/stories/")) contentType = "Story";

        return {
          platform: "instagram",
          displayName: "Instagram",
          contentType,
          url: cleanUrl,
          requiresAuthentication: true, // Instagram heavily restricts access without cookies
          supportsPlaylist: false,
          supportsAudio: false,
          supportsVideo: true,
          supportsMetadata: true,
          isSupported: true,
        };
      }

      // Facebook Detection
      if (host.includes("facebook.com") || host.includes("fb.watch") || host.includes("fb.gg")) {
        return {
          platform: "facebook",
          displayName: "Facebook",
          contentType: "Video",
          url: cleanUrl,
          requiresAuthentication: false, // some videos are public, some require login cookies
          supportsPlaylist: false,
          supportsAudio: true,
          supportsVideo: true,
          supportsMetadata: true,
          isSupported: true,
        };
      }

      // X (Twitter) Detection
      if (host.includes("twitter.com") || host.includes("x.com")) {
        return {
          platform: "twitter",
          displayName: "X (Twitter)",
          contentType: "Video",
          url: cleanUrl,
          requiresAuthentication: false, // publicly accessible occasionally, but cookies help
          supportsPlaylist: false,
          supportsAudio: false,
          supportsVideo: true,
          supportsMetadata: true,
          isSupported: true,
        };
      }

      // Reddit Detection
      if (host.includes("reddit.com") || host.includes("redd.it")) {
        return {
          platform: "reddit",
          displayName: "Reddit",
          contentType: "Video",
          url: cleanUrl,
          requiresAuthentication: false,
          supportsPlaylist: false,
          supportsAudio: true,
          supportsVideo: true,
          supportsMetadata: true,
          isSupported: true,
        };
      }

      // SoundCloud Detection
      if (host.includes("soundcloud.com")) {
        const isPlaylist = path.includes("/sets/");
        return {
          platform: "soundcloud",
          displayName: "SoundCloud",
          contentType: isPlaylist ? "Playlist" : "Audio",
          url: cleanUrl,
          requiresAuthentication: false,
          supportsPlaylist: isPlaylist,
          supportsAudio: true,
          supportsVideo: false,
          supportsMetadata: true,
          isSupported: true,
        };
      }

      // Twitch Detection
      if (host.includes("twitch.tv")) {
        const isVod = path.includes("/videos/") || path.includes("/v/");
        const isClip = path.includes("/clip") || host.includes("clips.twitch.tv");
        return {
          platform: "twitch",
          displayName: "Twitch",
          contentType: isClip ? "Clip" : isVod ? "VOD" : "Live Stream",
          url: cleanUrl,
          requiresAuthentication: false,
          supportsPlaylist: false,
          supportsAudio: true,
          supportsVideo: true,
          supportsMetadata: true,
          isSupported: true,
        };
      }

      // Dailymotion Detection
      if (host.includes("dailymotion.com") || host.includes("dai.ly")) {
        const isPlaylist = path.includes("/playlist/");
        return {
          platform: "dailymotion",
          displayName: "Dailymotion",
          contentType: isPlaylist ? "Playlist" : "Video",
          url: cleanUrl,
          requiresAuthentication: false,
          supportsPlaylist: isPlaylist,
          supportsAudio: true,
          supportsVideo: true,
          supportsMetadata: true,
          isSupported: true,
        };
      }

      // Bilibili Detection
      if (host.includes("bilibili.com") || host.includes("b23.tv")) {
        return {
          platform: "bilibili",
          displayName: "Bilibili",
          contentType: "Video",
          url: cleanUrl,
          requiresAuthentication: false,
          supportsPlaylist: false,
          supportsAudio: true,
          supportsVideo: true,
          supportsMetadata: true,
          isSupported: true,
        };
      }

      // Pinterest Detection
      if (host.includes("pinterest.com") || host.includes("pin.it")) {
        return {
          platform: "pinterest",
          displayName: "Pinterest",
          contentType: "Video",
          url: cleanUrl,
          requiresAuthentication: false,
          supportsPlaylist: false,
          supportsAudio: false,
          supportsVideo: true,
          supportsMetadata: true,
          isSupported: true,
        };
      }

      // Threads Detection
      if (host.includes("threads.net")) {
        return {
          platform: "threads",
          displayName: "Threads",
          contentType: "Post",
          url: cleanUrl,
          requiresAuthentication: false,
          supportsPlaylist: false,
          supportsAudio: false,
          supportsVideo: true,
          supportsMetadata: true,
          isSupported: true,
        };
      }

      // Generic fallback for any other URL (yt-dlp is very robust)
      return {
        platform: "generic",
        displayName: "Custom Video Link",
        contentType: "Video",
        url: cleanUrl,
        requiresAuthentication: false,
        supportsPlaylist: false,
        supportsAudio: true,
        supportsVideo: true,
        supportsMetadata: true,
        isSupported: true,
      };

    } catch (e) {
      return {
        platform: "invalid",
        displayName: "Invalid URL",
        contentType: "unknown",
        url: cleanUrl,
        requiresAuthentication: false,
        supportsPlaylist: false,
        supportsAudio: false,
        supportsVideo: false,
        supportsMetadata: false,
        isSupported: false,
      };
    }
  }
}

import { execFile, spawn } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";
import { StorageService } from "../storage/storage.service";
import { BinaryManager } from "./binary.manager";
import { SessionManager } from "./session.manager";
import { ExtendedSettingsManager } from "../database/extended-settings";
import { MetadataCache } from "./metadata.cache";

const execFileAsync = promisify(execFile);

export interface YtDlpFormat {
  formatId: string;
  ext: string;
  resolution: string;
  fps: number | null;
  vcodec: string | null;
  acodec: string | null;
  filesize: number | null;
  tbr: number | null;
}

export interface YtDlpMetadata {
  title: string;
  author: string;
  duration: string;
  duration_raw: number;
  size: number;
  thumbnail: string;
  description: string;
  categories: string[];
  channel: string;
  uploadDate: string;
  formats: YtDlpFormat[];
  resolutions: string[];
  fps: number | null;
  hdr: boolean;
  codec: string | null;
  container: string | null;
  bitrate: number | null;
  audioCodec: string | null;
  isPlaylist: boolean;
  playlistCount?: number;
}

export class YtDlpWrapper {
  // Static registry to track all active child processes by download id for graceful termination
  static activeProcesses: Map<string, any> = new Map();

  static killProcess(id: string): boolean {
    const child = this.activeProcesses.get(id);
    if (child) {
      console.log(`[YtDlpWrapper] Forcefully terminating child process for download ID: ${id}`);
      try {
        child.kill("SIGKILL");
        this.activeProcesses.delete(id);
        return true;
      } catch (err: any) {
        console.error(`[YtDlpWrapper] Failed to kill child process ${id}:`, err.message);
      }
    }
    return false;
  }

  /**
   * Checks if yt-dlp is installed and available (via BinaryManager).
   */
  static async checkAvailability(): Promise<boolean> {
    const res = await BinaryManager.resolveBinary("ytdlp");
    return res.source !== "none";
  }

  /**
   * Retrieves metadata of a given URL.
   */
  static async getMetadata(url: string, useBrowserCookies: boolean = false, isRetry: boolean = false): Promise<YtDlpMetadata> {
    // Check Cache First
    const cached = MetadataCache.get<YtDlpMetadata>(url);
    if (cached) {
      return cached;
    }

    const resolved = await BinaryManager.resolveBinary("ytdlp");
    if (resolved.source === "none") {
      throw new Error("yt-dlp binary is not available. Please install binaries in settings first.");
    }

    try {
      console.log(`[yt-dlp] Fetching real metadata via execFile for: ${url} (useBrowserCookies=${useBrowserCookies}, isRetry=${isRetry})`);
      
      const args = [
        "--dump-json",
        "--skip-download",
        "--no-playlist", // Just dump single item unless flat-playlist is explicitly handled
      ];

      if (useBrowserCookies) {
        const settings = ExtendedSettingsManager.load();
        if (settings.selectedBrowser) {
          const cookieVal = settings.selectedProfile 
            ? `${settings.selectedBrowser}:${settings.selectedProfile}` 
            : settings.selectedBrowser;
          args.push("--cookies-from-browser", cookieVal);
          console.log(`[yt-dlp] Fetching metadata with cookies from: ${cookieVal}`);
        }
      } else {
        // Automatically inject standard browser cookies if configured and enabled
        SessionManager.injectBrowserCookies(args);
      }

      args.push(url);

      // Use execFile which takes arguments as array, immune to shell command injection
      const { stdout } = await execFileAsync(resolved.path, args);

      const data = JSON.parse(stdout);

      const formats: YtDlpFormat[] = (data.formats || []).map((f: any) => ({
        formatId: f.format_id || "unknown",
        ext: f.ext || "unknown",
        resolution: f.resolution || (f.width && f.height ? `${f.width}x${f.height}` : "unknown"),
        fps: typeof f.fps === "number" ? f.fps : null,
        vcodec: f.vcodec || null,
        acodec: f.acodec || null,
        filesize: typeof f.filesize === "number" ? f.filesize : (typeof f.filesize_approx === "number" ? f.filesize_approx : null),
        tbr: typeof f.tbr === "number" ? f.tbr : null,
      }));

      const resolutionsList = Array.from(new Set<string>(
        (data.formats || [])
          .map((f: any) => f.height)
          .filter((h: any) => typeof h === "number" && h > 0)
          .map((h: number) => `${h}p`)
      )).sort((a, b) => parseInt(b) - parseInt(a));

      const isPlaylist = data._type === "playlist";

      const metadata: YtDlpMetadata = {
        title: data.title || "Unknown Title",
        author: data.uploader || data.channel || "Unknown Author",
        duration: this.formatSeconds(data.duration || 0),
        duration_raw: data.duration || 0,
        size: data.filesize || data.filesize_approx || 0,
        thumbnail: data.thumbnail || (data.thumbnails && data.thumbnails.length > 0 ? data.thumbnails[data.thumbnails.length - 1].url : ""),
        description: data.description || "",
        categories: data.categories || [],
        channel: data.channel || "",
        uploadDate: data.upload_date || "",
        formats,
        resolutions: resolutionsList,
        fps: data.fps || null,
        hdr: !!(data.dynamic_range && data.dynamic_range.toLowerCase().includes("hdr")),
        codec: data.vcodec || null,
        container: data.ext || null,
        bitrate: data.tbr || null,
        audioCodec: data.acodec || null,
        isPlaylist,
        playlistCount: isPlaylist ? (data.entries?.length || data.playlist_count || 0) : undefined,
      };

      // Save to Cache
      MetadataCache.set(url, metadata);

      return metadata;
    } catch (err: any) {
      console.error("[yt-dlp] Failed to extract live metadata:", err.message);
      
      const errorMsg = err.stderr || err.message || "";
      const isAuthError = errorMsg.includes("Sign in") || 
                          errorMsg.includes("confirm your age") || 
                          errorMsg.includes("Private video") || 
                          errorMsg.includes("is private") || 
                          errorMsg.includes("Login required") || 
                          errorMsg.includes("not available in your country") || 
                          errorMsg.includes("confirm you are not a bot");

      if (isAuthError && !useBrowserCookies && !isRetry) {
        const settings = ExtendedSettingsManager.load();
        if (settings.selectedBrowser) {
          console.log(`[yt-dlp] Auth/Age Restriction detected. Automatically retrying metadata fetch with browser session: ${settings.selectedBrowser}`);
          try {
            return await this.getMetadata(url, true, true);
          } catch (retryErr: any) {
            console.error(`[yt-dlp] Auto-retry metadata fetch with browser session failed:`, retryErr.message);
            throw new Error("Your browser session is unavailable or expired. Please sign in to YouTube in your selected browser and try again.");
          }
        }
      }

      // Parse error strings for friendly client responses
      if (errorMsg.includes("Incomplete YouTube ID") || errorMsg.includes("not a valid URL")) {
        throw new Error("Invalid URL: The provided URL is incorrect or malformed.");
      } else if (errorMsg.includes("Private video") || errorMsg.includes("is private")) {
        throw new Error("Private Video: This video is private and cannot be downloaded.");
      } else if (errorMsg.includes("Sign in to confirm your age") || errorMsg.includes("confirm your age")) {
        throw new Error("Age Restricted: This video is age-restricted and requires authentication.");
      } else if (errorMsg.includes("not available in your country") || errorMsg.includes("Geo-blocked")) {
        throw new Error("Geo Restricted: This video is not available in your country/region.");
      } else if (errorMsg.includes("This video has been deleted") || errorMsg.includes("deleted by the uploader")) {
        throw new Error("Deleted Video: This video has been deleted by the owner.");
      } else if (errorMsg.includes("is a live stream") || errorMsg.includes("live stream is not finished")) {
        throw new Error("Live Stream: Downloading active live streams is not supported.");
      }
      
      throw new Error(`Metadata extraction failed: ${err.message}`);
    }
  }

  /**
   * Retrieves flat playlist/channel metadata (titles, durations, urls of entries).
   */
  static async getFlatPlaylistMetadata(url: string, useBrowserCookies: boolean = false, isRetry: boolean = false): Promise<any> {
    // Check Cache First
    const cached = MetadataCache.get<any>(url);
    if (cached) {
      return cached;
    }

    const resolved = await BinaryManager.resolveBinary("ytdlp");
    if (resolved.source === "none") {
      throw new Error("yt-dlp binary is not available. Please install binaries in settings first.");
    }

    try {
      console.log(`[yt-dlp] Fetching flat playlist metadata for: ${url} (useBrowserCookies=${useBrowserCookies})`);
      const args = [
        "--dump-single-json",
        "--flat-playlist",
        "--skip-download"
      ];

      if (useBrowserCookies) {
        const settings = ExtendedSettingsManager.load();
        if (settings.selectedBrowser) {
          const cookieVal = settings.selectedProfile 
            ? `${settings.selectedBrowser}:${settings.selectedProfile}` 
            : settings.selectedBrowser;
          args.push("--cookies-from-browser", cookieVal);
        }
      } else {
        SessionManager.injectBrowserCookies(args);
      }

      args.push(url);

      const { stdout } = await execFileAsync(resolved.path, args);
      const data = JSON.parse(stdout);

      const rawEntries = data.entries || [];
      const entries = rawEntries.map((e: any, index: number) => {
        let entryUrl = e.url || e.webpage_url;
        if (!entryUrl && e.id) {
          if (url.includes("youtube.com") || url.includes("youtu.be")) {
            entryUrl = `https://www.youtube.com/watch?v=${e.id}`;
          } else {
            entryUrl = e.id;
          }
        }

        return {
          id: e.id || `item_${index}`,
          title: e.title || `Video ${index + 1}`,
          duration: e.duration ? this.formatSeconds(e.duration) : "00:00",
          duration_raw: e.duration || 0,
          url: entryUrl || "",
          thumbnail: e.thumbnail || (e.thumbnails && e.thumbnails.length > 0 ? e.thumbnails[e.thumbnails.length - 1].url : ""),
          uploader: e.uploader || e.author || data.uploader || data.title || "Unknown",
        };
      });

      const result = {
        title: data.title || "Unknown Playlist/Channel",
        uploader: data.uploader || data.channel || data.author || "Unknown Creator",
        videoCount: entries.length || data.playlist_count || 0,
        entries,
        platform: url.includes("youtube.com") || url.includes("youtu.be") ? "youtube" : "unknown"
      };

      // Save to Cache
      MetadataCache.set(url, result);

      return result;
    } catch (err: any) {
      console.error("[yt-dlp] Failed to extract flat playlist metadata:", err.message);
      const errorMsg = err.stderr || err.message || "";

      if ((errorMsg.includes("Sign in") || errorMsg.includes("confirm your age") || errorMsg.includes("Login required")) && !useBrowserCookies && !isRetry) {
        const settings = ExtendedSettingsManager.load();
        if (settings.selectedBrowser) {
          return await this.getFlatPlaylistMetadata(url, true, true);
        }
      }

      throw new Error(`Flat playlist metadata extraction failed: ${err.message}`);
    }
  }

  /**
   * Downloads a video or audio stream with interactive progress reporting.
   */
  static async downloadStream(
    id: string,
    url: string,
    format: string,
    quality: string,
    onProgress: (progress: number, speed: number, eta: number) => void,
    speedLimit?: number,
    useBrowserCookies: boolean = false,
    isRetry: boolean = false
  ): Promise<string> {
    const resolvedYtdlp = await BinaryManager.resolveBinary("ytdlp");
    const resolvedFfmpeg = await BinaryManager.resolveBinary("ffmpeg");

    if (resolvedYtdlp.source === "none") {
      throw new Error("yt-dlp binary is not found. Please verify/download binaries first.");
    }

    const outputFilename = `${id}_raw.${format}`;
    const outputPath = path.join(StorageService.DIRS.TEMP, outputFilename);

    console.log(`[yt-dlp] Initiating real download using spawn for: ${url} (useBrowserCookies=${useBrowserCookies}, isRetry=${isRetry})`);
    
    // Build arguments list safely to avoid shell evaluation entirely
    const args = [
      "--newline",
      "--no-playlist",
      "-o", outputPath,
    ];

    // Configure ffmpeg location if locally downloaded
    if (resolvedFfmpeg.source === "local") {
      args.push("--ffmpeg-location", path.dirname(resolvedFfmpeg.path));
    }

    // Configure speed limit throttling if requested
    if (speedLimit && speedLimit > 0) {
      args.push("--limit-rate", `${speedLimit}K`);
      console.log(`[yt-dlp] Dynamic throttling enabled. Speed limit set to: ${speedLimit} KB/s`);
    }

    // Handle format selection based on quality & format settings
    const isAudioOnly = ["mp3", "m4a", "wav", "flac"].includes(format);
    if (isAudioOnly) {
      args.push("-f", "ba/b");
      args.push("-x", "--audio-format", format);
    } else {
      // Video formats
      if (quality === "best") {
        args.push("-f", "bv*+ba/b");
      } else {
        const height = parseInt(quality);
        if (!isNaN(height)) {
          // Select best video of specified height, fallback to lower, merge with best audio
          args.push("-f", `bv*[height<=${height}]+ba/b`);
        } else {
          args.push("-f", "bv*+ba/b");
        }
      }
      
      // Auto merge into mp4 or specified container
      if (format === "mp4") {
        args.push("--merge-output-format", "mp4");
      } else if (format === "mkv") {
        args.push("--merge-output-format", "mkv");
      }
    }

    // Browser session cookies configuration
    if (useBrowserCookies) {
      const settings = ExtendedSettingsManager.load();
      if (settings.selectedBrowser) {
        const cookieVal = settings.selectedProfile 
          ? `${settings.selectedBrowser}:${settings.selectedProfile}` 
          : settings.selectedBrowser;
        args.push("--cookies-from-browser", cookieVal);
        console.log(`[yt-dlp] Spawn downloading with browser session: ${cookieVal}`);
      }
    } else {
      SessionManager.injectBrowserCookies(args);
    }

    // Add final url
    args.push(url);

    return new Promise((resolve, reject) => {
      const child = spawn(resolvedYtdlp.path, args);
      this.activeProcesses.set(id, child);
      let errorOutput = "";

      child.stdout.on("data", (data) => {
        const lines = data.toString().split("\n");
        for (const line of lines) {
          const parsed = this.parseProgressLine(line.trim());
          if (parsed) {
            onProgress(parsed.progress, parsed.speed, parsed.eta);
          }
        }
      });

      child.stderr.on("data", (data) => {
        errorOutput += data.toString();
      });

      child.on("close", async (code) => {
        this.activeProcesses.delete(id);
        if (code === 0) {
          // Check if file exists. If yt-dlp applied a different extension or output, resolve it.
          if (fs.existsSync(outputPath)) {
            resolve(outputPath);
          } else {
            // Sometimes post-processed audio files end up without _raw or have different suffixes,
            // let's scan the temp directory for the prefix of our id.
            try {
              const files = fs.readdirSync(StorageService.DIRS.TEMP);
              const matchedFile = files.find(f => f.startsWith(id));
              if (matchedFile) {
                resolve(path.join(StorageService.DIRS.TEMP, matchedFile));
              } else {
                reject(new Error("Download completed but target file could not be located on disk."));
              }
            } catch (dirErr: any) {
              reject(new Error(`Download finished but output file resolution failed: ${dirErr.message}`));
            }
          }
        } else {
          const errorMsg = errorOutput.trim();

          const isAuthError = errorMsg.includes("Sign in") || 
                              errorMsg.includes("confirm your age") || 
                              errorMsg.includes("Private video") || 
                              errorMsg.includes("is private") || 
                              errorMsg.includes("Login required") || 
                              errorMsg.includes("not available in your country") || 
                              errorMsg.includes("confirm you are not a bot");

          if (isAuthError && !useBrowserCookies && !isRetry) {
            const settings = ExtendedSettingsManager.load();
            if (settings.selectedBrowser) {
              console.log(`[yt-dlp] Auth required during active download. Automatically retrying with browser session: ${settings.selectedBrowser}`);
              try {
                const retryPath = await YtDlpWrapper.downloadStream(
                  id,
                  url,
                  format,
                  quality,
                  onProgress,
                  speedLimit,
                  true,
                  true
                );
                resolve(retryPath);
                return;
              } catch (retryErr: any) {
                console.error(`[yt-dlp] Active download retry with browser session failed:`, retryErr.message);
                reject(new Error("Your browser session is unavailable or expired. Please sign in to YouTube in your selected browser and try again."));
                return;
              }
            }
          }

          let finalError = `yt-dlp process failed with exit code ${code}`;
          if (errorMsg) {
            if (errorMsg.includes("Incomplete YouTube ID") || errorMsg.includes("not a valid URL")) {
              finalError = "Invalid URL: The provided URL is incorrect or malformed.";
            } else if (errorMsg.includes("Private video") || errorMsg.includes("is private")) {
              finalError = "Private Video: This video is private and cannot be downloaded.";
            } else if (errorMsg.includes("Sign in to confirm your age") || errorMsg.includes("confirm your age")) {
              finalError = "Age Restricted: This video is age-restricted and requires authentication.";
            } else if (errorMsg.includes("not available in your country") || errorMsg.includes("Geo-blocked")) {
              finalError = "Geo Restricted: This video is not available in your country/region.";
            } else if (errorMsg.includes("This video has been deleted") || errorMsg.includes("deleted by the uploader")) {
              finalError = "Deleted Video: This video has been deleted by the owner.";
            } else if (errorMsg.includes("is a live stream") || errorMsg.includes("live stream is not finished")) {
              finalError = "Live Stream: Downloading active live streams is not supported.";
            } else if (errorMsg.includes("No space left on device") || errorMsg.includes("Disk full")) {
              finalError = "Disk Full: The server disk space is full.";
            } else if (errorMsg.includes("Permission denied")) {
              finalError = "Permission Denied: File write permission was denied by the OS.";
            } else if (errorMsg.includes("ERROR:")) {
              const match = errorMsg.match(/ERROR:\s*(.+)/);
              finalError = match ? match[1] : errorMsg;
            }
          }
          reject(new Error(finalError));
        }
      });

      child.on("error", (err) => {
        this.activeProcesses.delete(id);
        reject(err);
      });
    });
  }


  /**
   * Parses progress from yt-dlp output.
   */
  public static parseProgressLine(line: string) {
    const percentMatch = line.match(/\[download\]\s+([0-9.]+)%/i);
    if (!percentMatch) return null;

    const progress = parseFloat(percentMatch[1]);

    let speed = 0;
    const speedMatch = line.match(/at\s+([0-9.]+)([a-zA-Z/]+)/i);
    if (speedMatch) {
      const val = parseFloat(speedMatch[1]);
      const unit = speedMatch[2].toLowerCase();
      if (unit.includes("k")) {
        speed = val * 1024;
      } else if (unit.includes("m")) {
        speed = val * 1024 * 1024;
      } else if (unit.includes("g")) {
        speed = val * 1024 * 1024 * 1024;
      } else {
        speed = val;
      }
    }

    let eta = 0;
    const etaMatch = line.match(/ETA\s+([0-9:]+)/i);
    if (etaMatch) {
      const parts = etaMatch[1].split(":");
      if (parts.length === 2) {
        eta = parseInt(parts[0]) * 60 + parseInt(parts[1]);
      } else if (parts.length === 3) {
        eta = parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseInt(parts[2]);
      }
    }

    return { progress, speed, eta };
  }

  private static formatSeconds(seconds: number): string {
    if (isNaN(seconds) || seconds <= 0) return "00:00";
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }
}

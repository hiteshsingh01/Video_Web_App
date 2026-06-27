import fs from "fs";
import path from "path";
import https from "https";
import http from "http";
import { URL } from "url";
import { exec } from "child_process";
import { promisify } from "util";
import AdmZip from "adm-zip";

const execAsync = promisify(exec);

export interface BinaryStatus {
  name: string;
  exists: boolean;
  path: string;
  version: string | null;
  source: "local" | "system" | "none";
}

export interface SystemBinariesStatus {
  platform: string;
  arch: string;
  binaries: {
    ytdlp: BinaryStatus;
    ffmpeg: BinaryStatus;
    ffprobe: BinaryStatus;
  };
  isFullyCapable: boolean;
}

export class BinaryManager {
  private static binariesDir = path.resolve(process.cwd(), "storage", "binaries");

  /**
   * Identifies the platform-specific directory name.
   */
  public static getPlatformFolder(): string {
    const platform = process.platform;
    if (platform === "win32") return "windows";
    if (platform === "darwin") return "macos";
    return "linux"; // Default fallback
  }

  /**
   * Retrieves the expected local paths of the binaries.
   */
  public static getLocalPaths() {
    const folder = this.getPlatformFolder();
    const isWin = process.platform === "win32";
    const ext = isWin ? ".exe" : "";

    const platformDir = path.join(this.binariesDir, folder);

    return {
      platformDir,
      ytdlp: path.join(platformDir, `yt-dlp${ext}`),
      ffmpeg: path.join(platformDir, `ffmpeg${ext}`),
      ffprobe: path.join(platformDir, `ffprobe${ext}`),
    };
  }

  /**
   * Checks for a binary in both the local storage and the system PATH.
   * Returns the exact path to use, plus details.
   */
  public static async resolveBinary(name: "ytdlp" | "ffmpeg" | "ffprobe"): Promise<{
    path: string;
    source: "local" | "system" | "none";
    version: string | null;
  }> {
    const localPaths = this.getLocalPaths();
    const targetLocalPath = localPaths[name];

    // 1. Check local storage
    if (fs.existsSync(targetLocalPath)) {
      try {
        const version = await this.getBinaryVersion(targetLocalPath, name);
        return { path: targetLocalPath, source: "local", version };
      } catch {
        // Local binary is broken, fall back
      }
    }

    // 2. Check system PATH
    const systemCmdName = name === "ytdlp" ? "yt-dlp" : name;
    try {
      await execAsync(`${systemCmdName} --version || ${systemCmdName} -version`);
      const version = await this.getBinaryVersion(systemCmdName, name);
      return { path: systemCmdName, source: "system", version };
    } catch {
      // Not in system path
    }

    return { path: "", source: "none", version: null };
  }

  /**
   * Gets the version of a given binary path.
   */
  private static async getBinaryVersion(binPath: string, name: "ytdlp" | "ffmpeg" | "ffprobe"): Promise<string | null> {
    try {
      if (name === "ytdlp") {
        const { stdout } = await execAsync(`"${binPath}" --version`);
        return stdout.trim();
      } else {
        // ffmpeg or ffprobe
        const { stdout } = await execAsync(`"${binPath}" -version`);
        const firstLine = stdout.split("\n")[0];
        const match = firstLine.match(/(?:version\s+)([^\s,]+)/i) || firstLine.match(/ffmpeg\s+([^\s,]+)/i);
        return match ? match[1] : "unknown";
      }
    } catch {
      return "unknown";
    }
  }

  /**
   * Returns the comprehensive system binary capability status.
   */
  public static async getStatus(): Promise<SystemBinariesStatus> {
    const [ytdlpRes, ffmpegRes, ffprobeRes] = await Promise.all([
      this.resolveBinary("ytdlp"),
      this.resolveBinary("ffmpeg"),
      this.resolveBinary("ffprobe"),
    ]);

    const isFullyCapable =
      ytdlpRes.source !== "none" && ffmpegRes.source !== "none" && ffprobeRes.source !== "none";

    return {
      platform: process.platform,
      arch: process.arch,
      binaries: {
        ytdlp: {
          name: "yt-dlp",
          exists: ytdlpRes.source !== "none",
          path: ytdlpRes.path,
          version: ytdlpRes.version,
          source: ytdlpRes.source,
        },
        ffmpeg: {
          name: "ffmpeg",
          exists: ffmpegRes.source !== "none",
          path: ffmpegRes.path,
          version: ffmpegRes.version,
          source: ffmpegRes.source,
        },
        ffprobe: {
          name: "ffprobe",
          exists: ffprobeRes.source !== "none",
          path: ffprobeRes.path,
          version: ffprobeRes.version,
          source: ffprobeRes.source,
        },
      },
      isFullyCapable,
    };
  }

  /**
   * Initiates download of all missing binaries or forces an update of all.
   */
  public static async downloadAll(force: boolean = false): Promise<void> {
    const status = await this.getStatus();
    const local = this.getLocalPaths();

    // Ensure folders exist
    if (!fs.existsSync(this.binariesDir)) {
      fs.mkdirSync(this.binariesDir, { recursive: true });
    }
    if (!fs.existsSync(local.platformDir)) {
      fs.mkdirSync(local.platformDir, { recursive: true });
    }

    const platform = process.platform;

    // 1. Download yt-dlp
    if (force || !status.binaries.ytdlp.exists || status.binaries.ytdlp.source !== "local") {
      let url = "";
      if (platform === "win32") {
        url = "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe";
      } else if (platform === "darwin") {
        url = "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos";
      } else {
        url = "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp";
      }

      console.log(`[BinaryManager] Downloading yt-dlp from: ${url}`);
      const tempFile = path.join(local.platformDir, "yt-dlp.tmp");
      await this.downloadWithRedirects(url, tempFile);
      
      if (fs.existsSync(local.ytdlp)) {
        fs.unlinkSync(local.ytdlp);
      }
      fs.renameSync(tempFile, local.ytdlp);
      if (platform !== "win32") {
        fs.chmodSync(local.ytdlp, 0o755);
      }
      console.log(`[BinaryManager] yt-dlp installed successfully at: ${local.ytdlp}`);
    }

    // 2. Download ffmpeg
    if (force || !status.binaries.ffmpeg.exists || status.binaries.ffmpeg.source !== "local") {
      let url = "";
      if (platform === "win32") {
        url = "https://github.com/ffbinaries/ffbinaries-prebuilt/releases/download/v6.1/ffmpeg-6.1-win-64.zip";
      } else if (platform === "darwin") {
        url = "https://github.com/ffbinaries/ffbinaries-prebuilt/releases/download/v6.1/ffmpeg-6.1-osx-64.zip";
      } else {
        url = "https://github.com/ffbinaries/ffbinaries-prebuilt/releases/download/v6.1/ffmpeg-6.1-linux-64.zip";
      }

      console.log(`[BinaryManager] Downloading FFmpeg from: ${url}`);
      const tempZip = path.join(local.platformDir, "ffmpeg.zip");
      await this.downloadWithRedirects(url, tempZip);
      this.extractZip(tempZip, local.platformDir);
      fs.unlinkSync(tempZip);

      const ext = platform === "win32" ? ".exe" : "";
      const extractedFfmpeg = path.join(local.platformDir, `ffmpeg${ext}`);
      if (fs.existsSync(extractedFfmpeg) && platform !== "win32") {
        fs.chmodSync(extractedFfmpeg, 0o755);
      }
      console.log(`[BinaryManager] FFmpeg installed successfully at: ${extractedFfmpeg}`);
    }

    // 3. Download ffprobe
    if (force || !status.binaries.ffprobe.exists || status.binaries.ffprobe.source !== "local") {
      let url = "";
      if (platform === "win32") {
        url = "https://github.com/ffbinaries/ffbinaries-prebuilt/releases/download/v6.1/ffprobe-6.1-win-64.zip";
      } else if (platform === "darwin") {
        url = "https://github.com/ffbinaries/ffbinaries-prebuilt/releases/download/v6.1/ffprobe-6.1-osx-64.zip";
      } else {
        url = "https://github.com/ffbinaries/ffbinaries-prebuilt/releases/download/v6.1/ffprobe-6.1-linux-64.zip";
      }

      console.log(`[BinaryManager] Downloading ffprobe from: ${url}`);
      const tempZip = path.join(local.platformDir, "ffprobe.zip");
      await this.downloadWithRedirects(url, tempZip);
      this.extractZip(tempZip, local.platformDir);
      fs.unlinkSync(tempZip);

      const ext = platform === "win32" ? ".exe" : "";
      const extractedFfprobe = path.join(local.platformDir, `ffprobe${ext}`);
      if (fs.existsSync(extractedFfprobe) && platform !== "win32") {
        fs.chmodSync(extractedFfprobe, 0o755);
      }
      console.log(`[BinaryManager] ffprobe installed successfully at: ${extractedFfprobe}`);
    }
  }

  /**
   * Downloads a file, supporting redirects recursively.
   */
  private static downloadWithRedirects(urlStr: string, destPath: string, depth: number = 0): Promise<void> {
    if (depth > 8) {
      return Promise.reject(new Error("Too many HTTP redirects"));
    }

    return new Promise((resolve, reject) => {
      const parsedUrl = new URL(urlStr);
      const requestModule = parsedUrl.protocol === "https:" ? https : http;

      const request = requestModule.get(urlStr, {
        headers: {
          "User-Agent": "Midea-Downloader",
        }
      }, (res) => {
        // Handle redirect codes: 301, 302, 303, 307, 308
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          const redirectUrl = new URL(res.headers.location, urlStr).toString();
          resolve(this.downloadWithRedirects(redirectUrl, destPath, depth + 1));
          return;
        }

        if (res.statusCode !== 200) {
          reject(new Error(`Server responded with status code: ${res.statusCode} for URL: ${urlStr}`));
          return;
        }

        const fileStream = fs.createWriteStream(destPath);
        res.pipe(fileStream);

        fileStream.on("finish", () => {
          fileStream.close();
          resolve();
        });

        fileStream.on("error", (err) => {
          fs.unlink(destPath, () => {});
          reject(err);
        });
      });

      request.on("error", (err) => {
        fs.unlink(destPath, () => {});
        reject(err);
      });
    });
  }

  /**
   * Extracts a ZIP file to a target directory.
   */
  private static extractZip(zipPath: string, targetDir: string): void {
    const zip = new AdmZip(zipPath);
    zip.extractAllTo(targetDir, true);
  }
}

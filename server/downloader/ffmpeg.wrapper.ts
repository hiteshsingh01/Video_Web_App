import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";
import { StorageService } from "../storage/storage.service";
import { BinaryManager } from "./binary.manager";

const execFileAsync = promisify(execFile);

export class FfmpegWrapper {
  // Static registry to track all active FFmpeg transcoding child processes by download id
  static activeProcesses: Map<string, any> = new Map();

  static killProcess(id: string): boolean {
    const child = this.activeProcesses.get(id);
    if (child) {
      console.log(`[FfmpegWrapper] Forcefully terminating ffmpeg process for ID: ${id}`);
      try {
        child.kill("SIGKILL");
        this.activeProcesses.delete(id);
        return true;
      } catch (err: any) {
        console.error(`[FfmpegWrapper] Failed to kill ffmpeg process ${id}:`, err.message);
      }
    }
    return false;
  }

  /**
   * Checks if FFmpeg is installed and available (via BinaryManager).
   */
  static async checkAvailability(): Promise<boolean> {
    const res = await BinaryManager.resolveBinary("ffmpeg");
    return res.source !== "none";
  }

  /**
   * Extracts audio from a video file, saving it as mp3.
   */
  static async extractAudio(id: string, inputPath: string, outputPath: string): Promise<string> {
    const resolved = await BinaryManager.resolveBinary("ffmpeg");
    if (resolved.source === "none") {
      throw new Error("FFmpeg executable is not available on this server.");
    }

    return new Promise((resolve, reject) => {
      console.log(`[FFmpeg] Transcoding native audio via execFile: ${inputPath} -> ${outputPath}`);
      const child = execFile(resolved.path, [
        "-y",
        "-i", inputPath,
        "-vn",
        "-acodec", "libmp3lame",
        "-q:a", "2",
        outputPath
      ], (err) => {
        this.activeProcesses.delete(id);
        if (err) {
          console.error("[FFmpeg] Native audio extraction failed:", err.message);
          reject(new Error(`Audio extraction failed: ${err.message}`));
        } else {
          resolve(outputPath);
        }
      });

      this.activeProcesses.set(id, child);
    });
  }


  /**
   * Probes a file to verify validity.
   */
  static async probeMedia(filePath: string): Promise<boolean> {
    const resolved = await BinaryManager.resolveBinary("ffprobe");
    if (resolved.source === "none") {
      return fs.existsSync(filePath);
    }

    try {
      await execFileAsync(resolved.path, [
        "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1",
        filePath
      ]);
      return true;
    } catch {
      return false;
    }
  }
}

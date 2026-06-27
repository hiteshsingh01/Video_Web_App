import { BinaryManager } from "./binary.manager";
import { isDbConnected } from "../database/client";

export interface SystemVersions {
  application: string;
  ytdlp: string;
  ffmpeg: string;
  ffprobe: string;
  databaseSchema: string;
  apiVersion: string;
}

export class VersionManager {
  public static APP_VERSION = "1.0.0-RC1";
  public static DB_SCHEMA_VERSION = "1.0.3";
  public static API_VERSION = "v1";

  /**
   * Aggregates and returns all version information.
   */
  public static async getVersions(): Promise<SystemVersions> {
    const binaryStatus = await BinaryManager.getStatus();

    return {
      application: this.APP_VERSION,
      ytdlp: binaryStatus.binaries.ytdlp.version || "Unknown",
      ffmpeg: binaryStatus.binaries.ffmpeg.version || "Unknown",
      ffprobe: binaryStatus.binaries.ffprobe.version || "Unknown",
      databaseSchema: this.DB_SCHEMA_VERSION,
      apiVersion: this.API_VERSION,
    };
  }
}

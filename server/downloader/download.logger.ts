import fs from "fs";
import path from "path";
import { StorageService } from "../storage/storage.service";

export class DownloadLogger {
  
  /**
   * Retrieves the path to the individual log file.
   */
  private static getLogPath(id: string): string {
    return path.join(StorageService.DIRS.LOGS, `${id}.log`);
  }

  /**
   * Appends a formatted line to the specific download log file.
   */
  static log(id: string, message: string) {
    try {
      const logPath = this.getLogPath(id);
      const timestamp = new Date().toISOString();
      const formattedLine = `[${timestamp}] ${message}\n`;
      
      // Ensure logs directory exists
      if (!fs.existsSync(StorageService.DIRS.LOGS)) {
        fs.mkdirSync(StorageService.DIRS.LOGS, { recursive: true });
      }

      fs.appendFileSync(logPath, formattedLine, "utf8");
    } catch (err: any) {
      console.error(`[DownloadLogger] Failed to write log for ${id}:`, err.message);
    }
  }

  /**
   * Reads and returns the entire log file for a specific download.
   */
  static getLogs(id: string): string {
    try {
      const logPath = this.getLogPath(id);
      if (fs.existsSync(logPath)) {
        return fs.readFileSync(logPath, "utf8");
      }
      return `[System] No logs found for download ID: ${id}`;
    } catch (err: any) {
      return `[Error] Failed to read logs: ${err.message}`;
    }
  }

  /**
   * Deletes the log file for a specific download.
   */
  static deleteLogs(id: string) {
    try {
      const logPath = this.getLogPath(id);
      if (fs.existsSync(logPath)) {
        fs.unlinkSync(logPath);
      }
    } catch (err: any) {
      console.error(`[DownloadLogger] Failed to delete log file for ${id}:`, err.message);
    }
  }
}

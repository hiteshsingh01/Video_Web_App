import fs from "fs";
import path from "path";
import { StorageService } from "../storage/storage.service";

export class UpdateLogger {
  private static getLogPath(): string {
    return path.join(StorageService.DIRS.LOGS, `update.log`);
  }

  static log(message: string) {
    try {
      const logPath = this.getLogPath();
      const timestamp = new Date().toISOString();
      const formattedLine = `[${timestamp}] ${message}\n`;
      
      if (!fs.existsSync(StorageService.DIRS.LOGS)) {
        fs.mkdirSync(StorageService.DIRS.LOGS, { recursive: true });
      }

      fs.appendFileSync(logPath, formattedLine, "utf8");
      console.log(`[UpdateLogger] ${message}`);
    } catch (err: any) {
      console.error(`[UpdateLogger] Failed to write update log:`, err.message);
    }
  }

  static getLogs(): string {
    try {
      const logPath = this.getLogPath();
      if (fs.existsSync(logPath)) {
        return fs.readFileSync(logPath, "utf8");
      }
      return `[System] No update logs found.`;
    } catch (err: any) {
      return `[Error] Failed to read update logs: ${err.message}`;
    }
  }

  static clearLogs() {
    try {
      const logPath = this.getLogPath();
      if (fs.existsSync(logPath)) {
        fs.writeFileSync(logPath, "", "utf8");
      }
    } catch (err: any) {
      console.error(`[UpdateLogger] Failed to clear update log:`, err.message);
    }
  }
}

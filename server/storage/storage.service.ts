import fs from "fs";
import path from "path";

export class StorageService {
  private static baseDir = path.resolve(process.cwd(), "storage");

  // Define structured directories
  public static readonly DIRS = {
    DOWNLOADS: path.join(this.baseDir, "downloads"),
    AUDIO: path.join(this.baseDir, "audio"),
    VIDEO: path.join(this.baseDir, "video"),
    SUBTITLES: path.join(this.baseDir, "subtitles"),
    THUMBNAILS: path.join(this.baseDir, "thumbnails"),
    TEMP: path.join(this.baseDir, "temp"),
    LOGS: path.join(this.baseDir, "logs"),
    AVATARS: path.join(this.baseDir, "avatars"),
    EXPORTS: path.join(this.baseDir, "exports"),
    BACKUPS: path.join(this.baseDir, "backups"),
  };

  /**
   * Initializes and ensures all storage directory structures exist.
   */
  static init() {
    console.log(`[Storage] Initializing storage structures in: ${this.baseDir}`);
    
    // Ensure base directory exists
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }

    // Ensure all subdirectories exist
    Object.values(this.DIRS).forEach((dirPath) => {
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
        console.log(`- Created directory: ${path.relative(process.cwd(), dirPath)}`);
      }
    });

    console.log("[Storage] All dedicated storage directories verified successfully.");
  }

  /**
   * Cleans up the temp storage directory.
   */
  static clearTemp() {
    try {
      const files = fs.readdirSync(this.DIRS.TEMP);
      files.forEach((file) => {
        const filePath = path.join(this.DIRS.TEMP, file);
        fs.rmSync(filePath, { recursive: true, force: true });
      });
      console.log("[Storage] Cleaned up temp storage successfully.");
    } catch (err: any) {
      console.error("[Storage] Failed to clear temp directory:", err.message);
    }
  }

  /**
   * Writes a file to a specific storage area.
   */
  static async saveFile(dir: string, filename: string, content: Buffer | string): Promise<string> {
    const filePath = path.join(dir, filename);
    await fs.promises.writeFile(filePath, content);
    return filePath;
  }

  /**
   * Deletes a file from storage.
   */
  static async deleteFile(filePath: string): Promise<boolean> {
    try {
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Gets absolute paths for relative requests.
   */
  static getPath(category: keyof typeof StorageService.DIRS, filename: string): string {
    return path.join(this.DIRS[category], filename);
  }
}

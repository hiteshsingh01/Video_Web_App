import fs from "fs";
import path from "path";

export interface ExtendedSettings {
  retryCount: number;
  retryDelay: number;
  fileCollisionPolicy: "skip" | "overwrite" | "rename";
  historyRetention: "30_days" | "90_days" | "forever";
  queueBehavior: "auto_start" | "manual";
  autoCleanup: boolean;
  queuePaused: boolean;
  selectedBrowser: string;
  selectedProfile: string;
  browserAuthEnabled: boolean;
  lastBrowserVerification: string;
  browserSessionStatus: "active" | "expired" | "not_configured" | "unsupported";
}

const DEFAULT_EXTENDED_SETTINGS: ExtendedSettings = {
  retryCount: 3,
  retryDelay: 2000,
  fileCollisionPolicy: "rename",
  historyRetention: "forever",
  queueBehavior: "auto_start",
  autoCleanup: false,
  queuePaused: false,
  selectedBrowser: "chrome",
  selectedProfile: "Default",
  browserAuthEnabled: false,
  lastBrowserVerification: "",
  browserSessionStatus: "not_configured",
};

export class ExtendedSettingsManager {
  private static filePath = path.resolve(process.cwd(), "storage", "extended_settings.json");

  static load(): ExtendedSettings {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, "utf8");
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_EXTENDED_SETTINGS,
          ...parsed,
        };
      }
    } catch (err: any) {
      console.warn("[ExtendedSettings] Failed to load settings, using defaults:", err.message);
    }
    return { ...DEFAULT_EXTENDED_SETTINGS };
  }

  static save(settings: Partial<ExtendedSettings>): ExtendedSettings {
    try {
      const current = this.load();
      const updated = { ...current, ...settings };
      
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.writeFileSync(this.filePath, JSON.stringify(updated, null, 2), "utf8");
      return updated;
    } catch (err: any) {
      console.error("[ExtendedSettings] Failed to save settings:", err.message);
      return { ...DEFAULT_EXTENDED_SETTINGS, ...settings } as ExtendedSettings;
    }
  }
}

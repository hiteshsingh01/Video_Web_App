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
  // Phase 4.2 fields
  resumeOnStartup: boolean;
  autoRecoverFailed: boolean;
  metadataCacheDuration: number; // in seconds
  tempCleanupOnStartup: boolean;
  crashRecoveryEnabled: boolean;
  healthMonitorInterval: number; // in seconds
  autoCleanupSchedule: "never" | "12_hours" | "24_hours" | "7_days";
  // Phase 4.3 Update fields
  autoCheckUpdates: boolean;
  autoUpdateYtdlp: boolean;
  autoUpdateFfmpeg: boolean;
  notifyOnly: boolean;
  updateChannel: "stable" | "beta";
  ignoredVersions: string[];
  // Phase 4.4 Desktop Release & First Run fields
  checkUpdatesOnStartup: boolean;
  launchOnStartup: boolean;
  openFolderOnComplete: boolean;
  minimizeToTray: boolean;
  rememberWindowSize: boolean;
  rememberWindowPosition: boolean;
  firstRunCompleted: boolean;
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
  // Phase 4.2 defaults
  resumeOnStartup: true,
  autoRecoverFailed: true,
  metadataCacheDuration: 3600, // 1 hour
  tempCleanupOnStartup: true,
  crashRecoveryEnabled: true,
  healthMonitorInterval: 60, // 60 seconds
  autoCleanupSchedule: "24_hours", // daily
  // Phase 4.3 defaults
  autoCheckUpdates: true,
  autoUpdateYtdlp: false,
  autoUpdateFfmpeg: false,
  notifyOnly: true,
  updateChannel: "stable",
  ignoredVersions: [],
  // Phase 4.4 defaults
  checkUpdatesOnStartup: true,
  launchOnStartup: false,
  openFolderOnComplete: true,
  minimizeToTray: false,
  rememberWindowSize: true,
  rememberWindowPosition: true,
  firstRunCompleted: false,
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

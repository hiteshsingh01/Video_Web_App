import { Router, Request, Response, NextFunction } from "express";
import { SettingsRepository } from "../database/settings.repository";
import { ExtendedSettingsManager } from "../database/extended-settings";
import { authenticate } from "../auth/auth.middleware";
import { UpdateManager } from "../downloader/update.manager";

const router = Router();

router.use(authenticate);

// Export settings backup
router.post("/export", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const backup = await UpdateManager.exportSettings(userId);
    res.json(backup);
  } catch (error) {
    next(error);
  }
});

// Import and restore settings backup
router.post("/import", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const result = await UpdateManager.importSettings(userId, req.body);
    if (result.success) {
      res.json({ success: true, message: "Settings configuration successfully restored." });
    } else {
      res.status(400).json({ success: false, message: result.error });
    }
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Get user preferences
router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    let settings = await SettingsRepository.findByUserId(userId);
    if (!settings) {
      // Create lazy defaults if not found
      settings = await SettingsRepository.updateByUserId(userId, {});
    }
    const extended = ExtendedSettingsManager.load();
    res.json({ ...settings, ...extended });
  } catch (error) {
    next(error);
  }
});

// Update user preferences
router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const body = req.body;

    const standardKeys = [
      "defaultFormat",
      "defaultQuality",
      "autoResume",
      "maxParallelDownloads",
      "speedLimit",
      "downloadFolder",
      "enableNotifications",
      "webhookUrl"
    ];

    const standardData: any = {};
    const extendedData: any = {};

    for (const key of Object.keys(body)) {
      if (standardKeys.includes(key)) {
        standardData[key] = body[key];
      } else {
        extendedData[key] = body[key];
      }
    }

    const updatedStandard = await SettingsRepository.updateByUserId(userId, standardData);
    const updatedExtended = ExtendedSettingsManager.save(extendedData);

    res.json({ ...updatedStandard, ...updatedExtended });
  } catch (error) {
    next(error);
  }
});

export const settingsRouter = router;

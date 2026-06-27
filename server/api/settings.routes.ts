import { Router, Request, Response, NextFunction } from "express";
import { SettingsRepository } from "../database/settings.repository";
import { ExtendedSettingsManager } from "../database/extended-settings";
import { authenticate } from "../auth/auth.middleware";

const router = Router();

router.use(authenticate);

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

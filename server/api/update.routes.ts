import { Router, Request, Response, NextFunction } from "express";
import { UpdateManager } from "../downloader/update.manager";
import { authenticate } from "../auth/auth.middleware";

const router = Router();

router.use(authenticate);

// Get current system update status
router.get("/status", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = await UpdateManager.checkForUpdates();
    res.json(status);
  } catch (error) {
    next(error);
  }
});

// Check for updates (active trigger)
router.post("/check", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = await UpdateManager.checkForUpdates();
    res.json(status);
  } catch (error) {
    next(error);
  }
});

// Perform application core update
router.post("/application", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UpdateManager.updateApplication();
    if (result.success) {
      res.json({ success: true, message: `Application updated successfully to v${result.version}.` });
    } else {
      res.status(500).json({ success: false, message: result.error });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Perform yt-dlp binary update
router.post("/ytdlp", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UpdateManager.updateYtdlp();
    if (result.success) {
      res.json({ success: true, message: `yt-dlp binary updated successfully to version ${result.version}.` });
    } else {
      res.status(500).json({ success: false, message: result.error });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Perform FFmpeg binary update
router.post("/ffmpeg", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UpdateManager.updateFfmpeg();
    if (result.success) {
      res.json({ success: true, message: `FFmpeg/FFprobe binaries updated successfully to version ${result.version}.` });
    } else {
      res.status(500).json({ success: false, message: result.error });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update the simulated remote versions for testing and validation
router.post("/simulate", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { application, ytdlp, ffmpeg } = req.body;
    UpdateManager.saveSimulatedVersions({ application, ytdlp, ffmpeg });
    res.json({ success: true, message: "Simulated remote versions successfully updated." });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export const updateRouter = router;

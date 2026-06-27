import { Router, Request, Response, NextFunction } from "express";
import { BinaryManager } from "../downloader/binary.manager";
import { authenticate } from "../auth/auth.middleware";

const router = Router();

// Require user authentication
router.use(authenticate);

/**
 * GET /api/system/binaries
 * Returns the capability and version status of yt-dlp, ffmpeg, and ffprobe
 */
router.get("/binaries", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = await BinaryManager.getStatus();
    res.json(status);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/system/binaries/update
 * Downloads or updates local platform-specific binaries
 */
router.post("/binaries/update", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const force = req.body.force === true;
    console.log(`[SystemRoutes] Manual trigger of binary update. Force: ${force}`);
    await BinaryManager.downloadAll(force);
    const status = await BinaryManager.getStatus();
    res.json({
      success: true,
      message: "System binaries downloaded and verified successfully.",
      status,
    });
  } catch (error: any) {
    next(error);
  }
});

export const systemRouter = router;
export default systemRouter;

import { Router, Request, Response, NextFunction } from "express";
import { authenticate } from "../auth/auth.middleware";
import { SessionManager } from "../downloader/session.manager";
import { ExtendedSettingsManager } from "../database/extended-settings";
import { AppError, ErrorCode } from "../utils/errors";

const router = Router();

// Protect all browser configuration and verification routes
router.use(authenticate);

/**
 * GET /api/browser/status
 * Returns current configuration and verification status of browser session integration
 */
router.get("/status", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = ExtendedSettingsManager.load();
    res.json({
      selectedBrowser: settings.selectedBrowser,
      selectedProfile: settings.selectedProfile,
      browserAuthEnabled: settings.browserAuthEnabled,
      lastBrowserVerification: settings.lastBrowserVerification,
      browserSessionStatus: settings.browserSessionStatus
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/browser/browsers
 * Scans and returns all supported browsers and their system/virtual status
 */
router.get("/browsers", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const list = await SessionManager.detectBrowsers();
    res.json(list);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/browser/profiles
 * Returns profiles for a specific browser or currently selected browser
 */
router.get("/profiles", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const browserId = req.query.browser ? String(req.query.browser) : ExtendedSettingsManager.load().selectedBrowser;
    const browsers = await SessionManager.detectBrowsers();
    const browser = browsers.find(b => b.id === browserId);
    
    if (!browser) {
      throw new AppError(ErrorCode.VALIDATION_ERROR, `Browser "${browserId}" is not supported or recognized.`, 400);
    }
    
    res.json(browser.profiles);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/browser/select
 * Updates configuration settings (selected browser, profile, enabled state)
 */
router.post("/select", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { browser, profile, enabled } = req.body;
    
    if (browser === undefined || profile === undefined || enabled === undefined) {
      throw new AppError(ErrorCode.VALIDATION_ERROR, "Fields 'browser', 'profile', and 'enabled' are required.", 400);
    }

    const updated = ExtendedSettingsManager.save({
      selectedBrowser: browser,
      selectedProfile: profile,
      browserAuthEnabled: enabled,
      browserSessionStatus: enabled ? "not_configured" : "not_configured"
    });

    console.log(`[BrowserAPI] User selected browser: ${browser}, profile: ${profile}, enabled: ${enabled}`);

    res.json({
      success: true,
      settings: {
        selectedBrowser: updated.selectedBrowser,
        selectedProfile: updated.selectedProfile,
        browserAuthEnabled: updated.browserAuthEnabled,
        browserSessionStatus: updated.browserSessionStatus
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/browser/refresh
 * Triggers re-detection of browsers and profiles
 */
router.post("/refresh", async (req: Request, res: Response, next: NextFunction) => {
  try {
    console.log("[BrowserAPI] Manual trigger to refresh browser/profile list");
    const list = await SessionManager.detectBrowsers();
    res.json({
      success: true,
      browsers: list
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/browser/test
 * Tests the browser-session authenticity against a specific URL
 */
router.post("/test", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { url } = req.body;
    if (!url) {
      throw new AppError(ErrorCode.DOWNLOAD_INVALID_URL, "A test URL is required.", 400);
    }

    console.log(`[BrowserAPI] Testing session authentication with URL: ${url}`);
    const outcome = await SessionManager.testAuthentication(url);
    res.json(outcome);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to test authentication."
    });
  }
});

/**
 * POST /api/browser/verify
 * Runs a self-check on the current selected browser cookie session
 */
router.post("/verify", async (req: Request, res: Response, next: NextFunction) => {
  try {
    console.log("[BrowserAPI] Running self-check session verification");
    const result = await SessionManager.verifySession();
    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Session verification failed."
    });
  }
});

export const browserRouter = router;

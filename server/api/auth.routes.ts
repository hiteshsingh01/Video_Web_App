import { Router, Request, Response, NextFunction } from "express";
import { AuthService } from "../auth/auth.service";
import { authenticate } from "../auth/auth.middleware";
import { env } from "../config/env";

const router = Router();

// Get authentication config
router.get("/config", async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({
      enableDevSeed: env.NODE_ENV === "development" && env.ENABLE_DEV_SEED === true,
    });
  } catch (error) {
    next(error);
  }
});

// Register a new user
router.post("/register", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }
    const result = await AuthService.registerUser(email, password, name);
    
    // Set cookie for browser sessions
    res.cookie("token", result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 24 * 60 * 60 * 1000, // 24h
    });

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

// Login
router.post("/login", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }
    const result = await AuthService.loginUser(email, password);

    // Set cookie for browser sessions
    res.cookie("token", result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 24 * 60 * 60 * 1000, // 24h
    });

    res.json(result);
  } catch (error) {
    next(error);
  }
});

// Logout
router.post("/logout", authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (req.token) {
      await AuthService.logoutUser(req.token);
    }
    res.clearCookie("token");
    res.json({ success: true, message: "Logged out successfully." });
  } catch (error) {
    next(error);
  }
});

// Get currently logged-in user profile
router.get("/me", authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    res.json({ user: req.user });
  } catch (error) {
    next(error);
  }
});

export const authRouter = router;

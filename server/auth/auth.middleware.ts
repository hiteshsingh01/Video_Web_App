import { Request, Response, NextFunction } from "express";
import { AuthService } from "./auth.service";
import { AppError, ErrorCode } from "../utils/errors";

// Extend Express Request type to include auth information
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        email: string;
        role: string;
      };
      token?: string;
    }
  }
}

/**
 * Middleware to enforce authentication on routes.
 */
export function authenticate(req: Request, res: Response, next: NextFunction) {
  try {
    let token = "";

    // 1. Check Authorization header
    const authHeader = req.headers["authorization"];
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    }

    // 2. Check cookies if cookie-parser is used
    if (!token && req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    // 3. Check query parameter
    if (!token && req.query && req.query.token) {
      token = String(req.query.token);
    }

    if (!token) {
      throw new AppError(ErrorCode.AUTH_UNAUTHORIZED, "Authentication token is missing.", 401);
    }

    const payload = AuthService.verifyToken(token);
    req.user = payload;
    req.token = token;
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Middleware to enforce admin-only access.
 */
export function authorizeAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError(ErrorCode.AUTH_UNAUTHORIZED, "Authentication required.", 401);
    }

    if (req.user.role !== "ADMIN") {
      throw new AppError(ErrorCode.AUTH_FORBIDDEN, "Access forbidden. Administrator privileges required.", 403);
    }

    next();
  } catch (error) {
    next(error);
  }
}

import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { prisma, isDbConnected, setDbConnected } from "../database/client";
import { UserRepository } from "../database/user.repository";
import { SettingsRepository } from "../database/settings.repository";
import { env } from "../config/env";
import { AppError, ErrorCode } from "../utils/errors";

const JWT_EXPIRES_IN = "24h";

export interface UserPayload {
  userId: string;
  email: string;
  role: string;
}

// In-memory sessions tracking fallback
const memSessions: Record<string, { userId: string; expiresAt: Date }> = {};

export class AuthService {
  static async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
  }

  static async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  static async registerUser(email: string, password: string, name?: string) {
    const existing = await UserRepository.findByEmail(email);
    if (existing) {
      throw new AppError(ErrorCode.AUTH_USER_EXISTS, "A user with this email already exists.", 409);
    }

    const passwordHash = await this.hashPassword(password);
    
    let user;
    if (isDbConnected()) {
      try {
        user = await prisma.user.create({
          data: {
            email,
            passwordHash,
            name,
            role: "USER",
            settings: {
              create: {},
            },
          },
        });
      } catch (err: any) {
        console.warn(`[Database] Failed to create user in PostgreSQL: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
        user = await UserRepository.registerInMemory(email, passwordHash, name);
      }
    } else {
      user = await UserRepository.registerInMemory(email, passwordHash, name);
    }

    const token = this.generateToken({ userId: user.id, email: user.email, role: user.role });
    return { user: { id: user.id, email: user.email, name: user.name, role: user.role }, token };
  }

  static async loginUser(email: string, password: string) {
    const user = await UserRepository.findByEmail(email);

    if (!user) {
      throw new AppError(ErrorCode.AUTH_INVALID_CREDENTIALS, "Invalid email or password.", 401);
    }

    const valid = await this.verifyPassword(password, user.passwordHash);
    if (!valid) {
      throw new AppError(ErrorCode.AUTH_INVALID_CREDENTIALS, "Invalid email or password.", 401);
    }

    const token = this.generateToken({ userId: user.id, email: user.email, role: user.role });

    // Store session
    if (isDbConnected()) {
      try {
        await prisma.session.upsert({
          where: { token },
          update: { expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
          create: {
            userId: user.id,
            token,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
        });
      } catch (err: any) {
        console.warn(`[Database] Failed to upsert session in PostgreSQL: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
        memSessions[token] = {
          userId: user.id,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        };
      }
    } else {
      memSessions[token] = {
        userId: user.id,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      };
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        avatarUrl: user.avatarUrl,
        settings: user.settings,
      },
      token,
    };
  }

  static async logoutUser(token: string) {
    if (isDbConnected()) {
      try {
        await prisma.session.delete({ where: { token } });
      } catch {
        // Ignore
      }
    } else {
      delete memSessions[token];
    }
  }

  static generateToken(payload: UserPayload): string {
    return jwt.sign(payload, env.JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  }

  static verifyToken(token: string): UserPayload {
    try {
      return jwt.verify(token, env.JWT_SECRET) as UserPayload;
    } catch {
      throw new AppError(ErrorCode.AUTH_UNAUTHORIZED, "Invalid or expired token.", 401);
    }
  }

  static async seedDefaultAdmin() {
    if (env.NODE_ENV !== "development" || !env.ENABLE_DEV_SEED) {
      console.log("[Auth] Default admin seeding bypassed (production or disabled in env configuration).");
      return;
    }
    try {
      const adminEmail = "admin@midea.local";
      const existing = await UserRepository.findByEmail(adminEmail);
      if (!existing) {
        const passwordHash = await this.hashPassword("MideaAdmin2026!");
        if (isDbConnected()) {
          await prisma.user.create({
            data: {
              email: adminEmail,
              name: "System Administrator",
              passwordHash,
              role: "ADMIN",
              settings: {
                create: {},
              },
            },
          });
        }
        console.log(`[Auth] Seeded default administrator account successfully: ${adminEmail} / MideaAdmin2026!`);
      }
    } catch (err) {
      console.warn("[Auth] Failed to seed default administrator:", err);
    }
  }
}
export { memSessions };

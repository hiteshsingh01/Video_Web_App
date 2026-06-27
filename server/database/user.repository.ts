import { prisma, isDbConnected, setDbConnected } from "./client";
import bcrypt from "bcryptjs";
import { env } from "../config/env";

// Seeded default memory admin/user accounts
const memUsers: any[] = [];

if (env.NODE_ENV === "development" && env.ENABLE_DEV_SEED) {
  memUsers.push({
    id: "mem-user-1",
    email: "admin@midea.local",
    // bcrypt hash for "MideaAdmin2026!"
    passwordHash: bcrypt.hashSync("MideaAdmin2026!", 10),
    role: "ADMIN",
    name: "System Administrator",
    avatarUrl: null,
    createdAt: new Date(),
    settings: {
      defaultFormat: "mp4",
      defaultQuality: "1080p",
      autoResume: true,
      maxParallelDownloads: 3,
      speedLimit: 0,
      downloadFolder: "C:/Downloads/MideaDownloads",
      enableNotifications: true,
      webhookUrl: "",
    }
  });
}

export class UserRepository {
  static async findById(id: string) {
    if (isDbConnected()) {
      try {
        return await prisma.user.findUnique({
          where: { id },
          include: { settings: true },
        });
      } catch (err: any) {
        console.warn(`[Database] findById query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }
    const u = memUsers.find((user) => user.id === id);
    return u ? { ...u } : null;
  }

  static async findByEmail(email: string) {
    if (isDbConnected()) {
      try {
        return await prisma.user.findUnique({
          where: { email },
          include: { settings: true },
        });
      } catch (err: any) {
        console.warn(`[Database] findByEmail query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }
    const u = memUsers.find((user) => user.email === email);
    return u ? { ...u } : null;
  }

  static async updateProfile(id: string, data: Partial<{ name: string; avatarUrl: string }>) {
    if (isDbConnected()) {
      try {
        return await prisma.user.update({
          where: { id },
          data,
        });
      } catch (err: any) {
        console.warn(`[Database] updateProfile query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }
    const u = memUsers.find((user) => user.id === id);
    if (u) {
      Object.assign(u, data);
      return { ...u };
    }
    throw new Error("User not found");
  }

  static async findAll() {
    if (isDbConnected()) {
      try {
        return await prisma.user.findMany({
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            email: true,
            role: true,
            name: true,
            avatarUrl: true,
            createdAt: true,
          },
        });
      } catch (err: any) {
        console.warn(`[Database] findAll query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }
    return memUsers.map((u) => ({
      id: u.id,
      email: u.email,
      role: u.role,
      name: u.name,
      avatarUrl: u.avatarUrl,
      createdAt: u.createdAt,
    }));
  }

  static async delete(id: string) {
    if (isDbConnected()) {
      try {
        return await prisma.user.delete({ where: { id } });
      } catch (err: any) {
        console.warn(`[Database] delete query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }
    const idx = memUsers.findIndex((u) => u.id === id);
    if (idx !== -1) {
      const removed = memUsers[idx];
      memUsers.splice(idx, 1);
      return removed;
    }
    throw new Error("User not found");
  }

  // Helper to add a registered user in memory
  static async registerInMemory(email: string, passwordHash: string, name?: string) {
    const id = `mem-user-${Date.now()}`;
    const newUser = {
      id,
      email,
      passwordHash,
      role: "USER",
      name: name || "User",
      avatarUrl: null,
      createdAt: new Date(),
      settings: {
        defaultFormat: "mp4",
        defaultQuality: "1080p",
        autoResume: true,
        maxParallelDownloads: 3,
        speedLimit: 0,
        downloadFolder: "C:/Downloads/MideaDownloads",
        enableNotifications: true,
        webhookUrl: "",
      }
    };
    memUsers.push(newUser);
    return newUser;
  }
}
export { memUsers };

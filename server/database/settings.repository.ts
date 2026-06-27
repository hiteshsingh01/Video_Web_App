import { prisma, isDbConnected, setDbConnected } from "./client";
import { memUsers } from "./user.repository";

export class SettingsRepository {
  static async findByUserId(userId: string) {
    if (isDbConnected()) {
      try {
        return await prisma.settings.findUnique({
          where: { userId },
        });
      } catch (err: any) {
        console.warn(`[Database] findByUserId query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }
    const u = memUsers.find((user) => user.id === userId);
    return u ? u.settings : null;
  }

  static async updateByUserId(
    userId: string,
    data: Partial<{
      defaultFormat: string;
      defaultQuality: string;
      autoResume: boolean;
      maxParallelDownloads: number;
      speedLimit: number;
      downloadFolder: string;
      enableNotifications: boolean;
      webhookUrl: string;
    }>
  ) {
    if (isDbConnected()) {
      try {
        return await prisma.settings.upsert({
          where: { userId },
          update: data,
          create: {
            userId,
            ...data,
          },
        });
      } catch (err: any) {
        console.warn(`[Database] updateByUserId query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }

    const u = memUsers.find((user) => user.id === userId);
    if (u) {
      u.settings = {
        ...u.settings,
        ...data,
      };
      return u.settings;
    }
    throw new Error("User settings scope not found in memory");
  }
}

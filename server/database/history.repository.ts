import { prisma, isDbConnected, setDbConnected } from "./client";

let memHistory: any[] = [
  {
    id: "hist-1",
    userId: "mem-user-1",
    url: "https://soundcloud.com/daft-punk-official/get-lucky",
    title: "Daft Punk - Get Lucky (Official Audio)",
    thumbnail: "https://images.unsplash.com/photo-1614680376593-902f74fa0d41?w=800&auto=format&fit=crop&q=60",
    duration: "04:08",
    size: 9800000,
    format: "mp3",
    quality: "audio-320",
    status: "completed",
    category: "audio",
    site: "soundcloud",
    author: "Daft Punk",
    completedAt: new Date(Date.now() - 3600000 * 24),
    filePath: "/storage/audio/get_lucky.mp3",
  },
  {
    id: "hist-2",
    userId: "mem-user-1",
    url: "https://www.tiktok.com/@khaby.lame/video/7000000000",
    title: "Khaby Lame - Easy life hack debunked",
    thumbnail: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=60",
    duration: "00:45",
    size: 15400000,
    format: "mp4",
    quality: "720p",
    status: "completed",
    category: "short",
    site: "tiktok",
    author: "Khaby Lame",
    completedAt: new Date(Date.now() - 3600000 * 48),
    filePath: "/storage/video/easy_hack.mp4",
  }
];

export class HistoryRepository {
  static async create(data: {
    userId: string;
    url: string;
    title: string;
    thumbnail?: string;
    duration?: string;
    size?: number;
    format: string;
    quality: string;
    status: string;
    error?: string;
    category: string;
    site: string;
    author?: string;
    filePath?: string;
  }) {
    if (isDbConnected()) {
      try {
        return await prisma.downloadHistory.create({ data });
      } catch (err: any) {
        console.warn(`[Database] create history query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }

    const newItem = {
      id: `hist-${Date.now()}`,
      completedAt: new Date(),
      ...data,
    };
    memHistory.unshift(newItem);
    return newItem;
  }

  static async findByUserId(userId: string) {
    if (isDbConnected()) {
      try {
        return await prisma.downloadHistory.findMany({
          where: { userId },
          orderBy: { completedAt: "desc" },
        });
      } catch (err: any) {
        console.warn(`[Database] findByUserId history query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }
    return memHistory.filter((h) => h.userId === userId);
  }

  static async findAll() {
    if (isDbConnected()) {
      try {
        return await prisma.downloadHistory.findMany({
          orderBy: { completedAt: "desc" },
        });
      } catch (err: any) {
        console.warn(`[Database] findAll history query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }
    return [...memHistory];
  }

  static async delete(id: string) {
    if (isDbConnected()) {
      try {
        return await prisma.downloadHistory.delete({ where: { id } });
      } catch (err: any) {
        console.warn(`[Database] delete history query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }
    const idx = memHistory.findIndex((h) => h.id === id);
    if (idx !== -1) {
      const removed = memHistory[idx];
      memHistory.splice(idx, 1);
      return removed;
    }
    throw new Error("History log not found in memory");
  }

  static async clearAllByUserId(userId: string) {
    if (isDbConnected()) {
      try {
        return await prisma.downloadHistory.deleteMany({ where: { userId } });
      } catch (err: any) {
        console.warn(`[Database] clearAllByUserId history query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }
    const before = memHistory.length;
    memHistory = memHistory.filter((h) => h.userId !== userId);
    return { count: before - memHistory.length };
  }
}
export { memHistory };

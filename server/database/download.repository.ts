import { prisma, isDbConnected, setDbConnected } from "./client";

// High-fidelity in-memory storage fallback for active downloads
let memDownloads: any[] = [
  {
    id: "dl-1",
    userId: "mem-user-1",
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    title: "Rick Astley - Never Gonna Give You Up (Official Video)",
    thumbnail: "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg",
    duration: "03:32",
    size: 45209800,
    downloaded: 45209800,
    progress: 100,
    speed: 0,
    eta: 0,
    format: "mp4",
    quality: "1080p",
    status: "completed",
    createdAt: new Date(Date.now() - 3600000 * 4),
    updatedAt: new Date(Date.now() - 3600000 * 4),
    category: "video",
    site: "youtube",
    author: "Rick Astley",
    queueIndex: 1,
  },
  {
    id: "dl-2",
    userId: "mem-user-1",
    url: "https://www.youtube.com/watch?v=9bZkp7q19f0",
    title: "PSY - GANGNAM STYLE(강남스타일) M/V",
    thumbnail: "https://img.youtube.com/vi/9bZkp7q19f0/maxresdefault.jpg",
    duration: "04:12",
    size: 112450000,
    downloaded: 48200000,
    progress: 42.8,
    speed: 8240000,
    eta: 8,
    format: "mp4",
    quality: "1080p",
    status: "downloading",
    createdAt: new Date(),
    updatedAt: new Date(),
    category: "video",
    site: "youtube",
    author: "officialpsy",
    queueIndex: 2,
  },
  {
    id: "dl-3",
    userId: "mem-user-1",
    url: "https://vimeo.com/76979871",
    title: "The Mountain - Stunning Timelapse Video",
    thumbnail: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&auto=format&fit=crop&q=60",
    duration: "03:09",
    size: 32000000,
    downloaded: 0,
    progress: 0,
    speed: 0,
    eta: 0,
    format: "mkv",
    quality: "2160p",
    status: "queued",
    createdAt: new Date(Date.now() - 600000),
    updatedAt: new Date(Date.now() - 600000),
    category: "video",
    site: "vimeo",
    author: "TSO Photography",
    queueIndex: 3,
  }
];

export class DownloadRepository {
  static async create(data: {
    userId: string;
    url: string;
    title: string;
    thumbnail?: string;
    duration?: string;
    size?: number;
    format: string;
    quality: string;
    category: string;
    site: string;
    author?: string;
    status?: string;
  }) {
    if (isDbConnected()) {
      try {
        const last = await prisma.download.findFirst({
          orderBy: { queueIndex: "desc" },
          select: { queueIndex: true },
        });
        const queueIndex = (last?.queueIndex ?? 0) + 1;
        return await prisma.download.create({
          data: { ...data, queueIndex },
        });
      } catch (err: any) {
        console.warn(`[Database] create query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }

    const nextIndex = memDownloads.length + 1;
    const newItem = {
      id: `dl-${Date.now()}`,
      downloaded: 0,
      progress: 0,
      speed: 0,
      eta: 0,
      status: data.status || "queued",
      createdAt: new Date(),
      updatedAt: new Date(),
      queueIndex: nextIndex,
      ...data,
    };
    memDownloads.push(newItem);
    return newItem;
  }

  static async findById(id: string) {
    if (isDbConnected()) {
      try {
        return await prisma.download.findUnique({ where: { id } });
      } catch (err: any) {
        console.warn(`[Database] findById query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }
    return memDownloads.find((d) => d.id === id) || null;
  }

  static async findActiveByUserId(userId: string) {
    if (isDbConnected()) {
      try {
        return await prisma.download.findMany({
          where: { userId },
          orderBy: { queueIndex: "asc" },
        });
      } catch (err: any) {
        console.warn(`[Database] findActiveByUserId query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }
    return memDownloads.filter((d) => d.userId === userId).sort((a, b) => a.queueIndex - b.queueIndex);
  }

  static async findAllActive() {
    if (isDbConnected()) {
      try {
        return await prisma.download.findMany({
          orderBy: { queueIndex: "asc" },
        });
      } catch (err: any) {
        console.warn(`[Database] findAllActive query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }
    return [...memDownloads].sort((a, b) => a.queueIndex - b.queueIndex);
  }

  static async update(id: string, data: Partial<{
    title: string;
    thumbnail: string;
    duration: string;
    size: number;
    downloaded: number;
    progress: number;
    speed: number;
    eta: number;
    status: string;
    error: string;
    author: string;
  }>) {
    if (isDbConnected()) {
      try {
        return await prisma.download.update({
          where: { id },
          data,
        });
      } catch (err: any) {
        console.warn(`[Database] update query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }

    const idx = memDownloads.findIndex((d) => d.id === id);
    if (idx !== -1) {
      memDownloads[idx] = {
        ...memDownloads[idx],
        ...data,
        updatedAt: new Date(),
      };
      return memDownloads[idx];
    }
    throw new Error("Download item not found in memory");
  }

  static async delete(id: string) {
    if (isDbConnected()) {
      try {
        return await prisma.download.delete({ where: { id } });
      } catch (err: any) {
        console.warn(`[Database] delete query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }
    const idx = memDownloads.findIndex((d) => d.id === id);
    if (idx !== -1) {
      const removed = memDownloads[idx];
      memDownloads.splice(idx, 1);
      return removed;
    }
    throw new Error("Download item not found in memory");
  }

  static async clearCompletedByUserId(userId: string) {
    if (isDbConnected()) {
      try {
        return await prisma.download.deleteMany({
          where: { userId, status: "completed" },
        });
      } catch (err: any) {
        console.warn(`[Database] clearCompletedByUserId query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }
    const before = memDownloads.length;
    memDownloads = memDownloads.filter((d) => !(d.userId === userId && d.status === "completed"));
    return { count: before - memDownloads.length };
  }

  static async getNextQueued(maxCount: number = 1) {
    if (isDbConnected()) {
      try {
        return await prisma.download.findMany({
          where: { status: "queued" },
          orderBy: { queueIndex: "asc" },
          take: maxCount,
        });
      } catch (err: any) {
        console.warn(`[Database] getNextQueued query failed: ${err.message}. Demoting to in-memory.`);
        setDbConnected(false);
      }
    }
    return memDownloads
      .filter((d) => d.status === "queued")
      .sort((a, b) => a.queueIndex - b.queueIndex)
      .slice(0, maxCount);
  }
}
export { memDownloads };

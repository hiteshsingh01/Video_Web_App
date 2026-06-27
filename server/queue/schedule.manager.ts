import fs from "fs";
import path from "path";
import { DownloadRepository } from "../database/download.repository";
import { QueueManager } from "./queue.manager";

export interface ScheduledTask {
  id: string;
  downloadId: string;
  runAt?: string; // ISO date string
  afterDownloadId?: string; // Chained sequence
}

export class ScheduleManager {
  private static filePath = path.resolve(process.cwd(), "storage", "schedules.json");
  private static intervalId: any = null;

  static load(): ScheduledTask[] {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, "utf8");
        return JSON.parse(raw);
      }
    } catch (err: any) {
      console.warn("[ScheduleManager] Failed to load schedules:", err.message);
    }
    return [];
  }

  static save(tasks: ScheduledTask[]) {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.filePath, JSON.stringify(tasks, null, 2), "utf8");
    } catch (err: any) {
      console.error("[ScheduleManager] Failed to save schedules:", err.message);
    }
  }

  static async scheduleDownload(downloadId: string, options: { runAt?: Date; afterDownloadId?: string }) {
    const tasks = this.load();
    const task: ScheduledTask = {
      id: `sch-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      downloadId,
      runAt: options.runAt ? options.runAt.toISOString() : undefined,
      afterDownloadId: options.afterDownloadId,
    };

    tasks.push(task);
    this.save(tasks);

    // Update download status to "scheduled"
    await DownloadRepository.update(downloadId, {
      status: "scheduled" as any, // Cast if needed for enum type checks
    });

    console.log(`[ScheduleManager] Scheduled download ${downloadId} successfully.`);
    return task;
  }

  /**
   * Periodically checks and triggers scheduled downloads
   */
  static startMonitoring() {
    if (this.intervalId) return;

    console.log("[ScheduleManager] Starting background scheduler monitoring...");
    this.intervalId = setInterval(async () => {
      try {
        await this.checkScheduledTasks();
      } catch (err: any) {
        console.error("[ScheduleManager] Error checking scheduled tasks:", err.message);
      }
    }, 10000); // Check every 10 seconds
  }

  static stopMonitoring() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private static async checkScheduledTasks() {
    const tasks = this.load();
    if (tasks.length === 0) return;

    const remainingTasks: ScheduledTask[] = [];
    const now = new Date();

    for (const task of tasks) {
      if (task.runAt) {
        const runTime = new Date(task.runAt);
        if (now >= runTime) {
          console.log(`[ScheduleManager] Task ${task.id} (Download: ${task.downloadId}) is due. Triggering...`);
          await this.triggerDownload(task.downloadId);
        } else {
          remainingTasks.push(task);
        }
      } else {
        remainingTasks.push(task); // Chained sequences are triggered reactively, keep them
      }
    }

    if (tasks.length !== remainingTasks.length) {
      this.save(remainingTasks);
    }
  }

  private static async triggerDownload(downloadId: string) {
    try {
      const item = await DownloadRepository.findById(downloadId);
      if (item) {
        // Change status to queued
        await DownloadRepository.update(downloadId, { status: "queued" });
        // Add to Queue
        await QueueManager.addJob(downloadId);
        console.log(`[ScheduleManager] Triggered queued start for: ${downloadId}`);
      }
    } catch (err: any) {
      console.error(`[ScheduleManager] Failed to trigger scheduled job ${downloadId}:`, err.message);
    }
  }

  /**
   * Reactively triggers downloads scheduled to run after another completes (chaining)
   */
  static async triggerChainedDownload(completedDownloadId: string) {
    const tasks = this.load();
    const remainingTasks: ScheduledTask[] = [];

    for (const task of tasks) {
      if (task.afterDownloadId === completedDownloadId) {
        console.log(`[ScheduleManager] Chained task detected! Triggering download ${task.downloadId} after ${completedDownloadId} completed.`);
        await this.triggerDownload(task.downloadId);
      } else {
        remainingTasks.push(task);
      }
    }

    if (tasks.length !== remainingTasks.length) {
      this.save(remainingTasks);
    }
  }
}

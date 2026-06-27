import express from "express";
import http from "http";
import path from "path";
import cors from "cors";
import cookieParser from "cookie-parser";
import { createServer as createViteServer } from "vite";

// Modules imports
import { env } from "./server/config/env";
import { checkDbConnection } from "./server/database/client";
import { AuthService } from "./server/auth/auth.service";
import { StorageService } from "./server/storage/storage.service";
import { QueueManager } from "./server/queue/queue.manager";
import { WebSocketService } from "./server/websocket/websocket.service";
import { apiRouter } from "./server/api";
import { errorHandler } from "./server/utils/errors";
import { BinaryManager } from "./server/downloader/binary.manager";
import { DownloadHealthMonitor } from "./server/downloader/health.monitor";
import { MetadataCache } from "./server/downloader/metadata.cache";
import { UpdateManager } from "./server/downloader/update.manager";
import { ReleaseMetadataManager } from "./server/downloader/release-metadata.manager";

async function bootServer() {
  const app = express();
  const server = http.createServer(app);
  const PORT = 3000;

  // 1. Initialize dedicated storage vaults programmatically
  StorageService.init();

  // Generate version and build info metadata in /release
  ReleaseMetadataManager.generateMetadataFiles();

  // Trigger download of system binaries asynchronously on boot to ensure prompt engine readiness
  BinaryManager.downloadAll().catch((err) => {
    console.error("❌ [Startup] Failed to verify/download platform binaries:", err.message);
  });

  // 2. Verify database connection (PostgreSQL/Prisma singleton)
  await checkDbConnection();

  // 3. Seed default administrator accounts
  await AuthService.seedDefaultAdmin();

  // 4. Attach standard request-handling middlewares
  app.use(cors({
    origin: true,
    credentials: true,
  }));
  app.use(express.json());
  app.use(cookieParser());

  // Inject a standard Request ID header for audits and error tracing
  app.use((req, res, next) => {
    const requestId = `req-${Math.random().toString(36).substr(2, 9)}`;
    req.headers["x-request-id"] = requestId;
    res.setHeader("X-Request-ID", requestId);
    console.log(`[HTTP Request] ${req.method} ${req.url} (Request ID: ${requestId})`);
    next();
  });

  // 5. Mount modular REST API controllers
  app.use("/api", apiRouter);

  // 6. Bind real-time WebSocket capabilities onto the same HTTP server port
  WebSocketService.init(server);

  // 7. Mount front-end assets (Vite dev middleware vs. production static)
  if (process.env.NODE_ENV !== "production") {
    console.log("[Vite] Integrating development asset rendering middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("[Static] Serving compiled production UI bundles...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // 8. Bind centralized safety-net error handler (must be last express middleware)
  app.use(errorHandler);

  // 9. Sync background download queue on startup
  await QueueManager.syncOnStartup();

  // 9.2 Initialize Enterprise Health Monitor & Metadata Cache
  try {
    MetadataCache.init();
    DownloadHealthMonitor.start();
    UpdateManager.initSimulatedVersions();
    console.log("ℹ️ [Startup] Enterprise health monitor, metadata cache, and update manager initialized successfully.");
  } catch (err: any) {
    console.error("❌ [Startup] Failed to initialize health monitor or metadata cache:", err.message);
  }

  // 9.5 Start scheduler monitoring
  try {
    const { ScheduleManager } = await import("./server/queue/schedule.manager");
    ScheduleManager.startMonitoring();
  } catch (schErr: any) {
    console.error("❌ [Startup] Failed to initialize scheduler monitoring:", schErr.message);
  }

  // 10. Start Server
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`=============================================================`);
    console.log(`🚀 Midea Downloader Engine Server Initialized.`);
    console.log(`🌐 Platform-independent engine listening at http://0.0.0.0:${PORT}`);
    if (env.NODE_ENV === "development" && env.ENABLE_DEV_SEED) {
      console.log(`🔐 Admin Default Login: admin@midea.local / MideaAdmin2026!`);
    }
    console.log(`=============================================================`);
  });
}

bootServer().catch((err) => {
  console.error("❌ [CRITICAL] Failed to boot system server:", err);
  process.exit(1);
});

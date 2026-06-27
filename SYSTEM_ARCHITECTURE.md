# Midea Downloader - System Architecture Specification
This document outlines the system architecture, component topology, error-handling states, and resilience boundaries of the **Midea Downloader** application.

---

## 1. High-Level Component Design

The Midea Downloader is structured as a full-stack, decoupled single-page application (SPA) with a high-performance Express.js backend. It leverages native OS binary wrappers and persistent state synchronization queues.

```
                           +----------------------------------------+
                           |           React SPA Frontend           |
                           |   (Vite, Tailwind, motion/react)       |
                           +-------------------------------+--------+
                                                           |
                                                           | (REST APIs & WebSockets)
                                                           v
                           +-------------------------------+--------+
                           |            Express.js Server           |
                           |   (Auth Guards, JWT, Sys Diagnostics)  |
                           +-----+-------------------+---------+----+
                                 |                   |         |
                                 v                   v         v
                    +------------+---+  +------------+--+  +---+------------+
                    |  Database Tier |  | Queue Engine  |  | OS Binaries    |
                    |  (PostgreSQL)  |  |  (Redis DB)   |  | (yt-dlp/FFmpeg)|
                    |  Prisma Client |  | Memory Cache  |  | Child Procs    |
                    +----------------+  +---------------+  +----------------+
```

---

## 2. Layered Responsibilities

### 2.1 Presentational Layer (React + Vite)
- **State Management**: Local React hooks combined with an authenticated centralized context for auth token persistence.
- **Micro-Animations**: Uses `motion/react` to provide fluid tab transitions, loading bar state changes, and modal slide-ins.
- **Desktop Readiness**: Bundles a **Welcome Wizard** on first boot to diagnose dependencies (Database, Redis, yt-dlp, FFmpeg) and lets users toggle autostart or tray minimization flags. Includes an **About Page** for live licensing, copyright, and changelog presentation.

### 2.2 Backend API Middleware (Express.js)
- **Security Interceptors**: Authenticates endpoints using a custom JSON Web Token (`JWT`) header bearer parsing scheme.
- **Diagnostics Broker**: Exposes OS statistics, memory footprints, active websocket channels, and binary health status to frontend callers via `/api/system/*` routes.
- **System Backup Center**: Implements schema-validated JSON serialization for importing/exporting user profiles and downloader settings.

### 2.3 Task Dispatcher & Resume Engines
- **Queue Manager**: Organizes multi-stage tasks (metadata extraction -> downloading -> transcoding -> audio stitching -> finalization).
- **Graceful Fallbacks**:
  - **Database**: If a live PostgreSQL engine is disconnected, the system automatically falls back to an in-memory SQLite connector to maintain core app boot, flagging a sandboxed warning on the dashboard.
  - **Queue Scheduler**: Real-time cron engine falls back to in-memory priority maps if Redis clusters are unreachable.

### 2.4 Command Execution Safeguards (Security Audited)
- **Path Traversal Protection**: Ensures file operations (downloads, thumbnail generation) are confined within pre-validated directories.
- **Command Injection Prevention**: Restricts inputs forwarded to `child_process.execFile` or `spawn` to prevent dynamic command manipulation or environment shell escapes.

---

## 3. Storage Hierarchy & Volume Layouts

To maintain portability and strict desktop boundaries, folders are resolved relative to the runtime root:

```
/ (Workspace Root)
├── /downloads          - Stores completed media downloads (videos, mp3s)
├── /temp               - Temporary segmented parts or raw audio fragments before transcoding
├── /logs               - Production diagnostic printouts and stack-trace dumps
├── /thumbnails         - Cached cover art downloaded from video targets
├── /backups            - Stored JSON exports of configurations and downloader histories
```

---

## 4. Multi-Threading & Transcoding Pipeline

```
  Video URL Entered -> [yt-dlp Extractor]
                             |
                             | (Fetches JSON Metadata streams)
                             v
                     [Metadata Cache] (Caches schemas for 15 minutes)
                             |
                             v
                    [Queue Manager]
                             |
                             | (Pushes task ID into Redis Queue / Fallback Map)
                             v
                    [Active Worker Thread]
                             |
                 +-----------+-----------+
                 |                       |
                 v                       v
     (Stream A - High Video)   (Stream B - Audio Only)
                 |                       |
                 +-----------+-----------+
                             |
                             | (Individual fragment downloads complete)
                             v
                     [FFmpeg Transcoder]
                             |
                             | (Stitches/Merges streams into unified container)
                             v
                     [Final Destination]
```

---

## 5. Security & Isolation Matrix

| Threat Vector | Mitigation Strategy | Implementation Details |
| :--- | :--- | :--- |
| **Command Injection** | Input Sanitization & Static API Arguments | yt-dlp and FFmpeg are invoked using strictly structured argument arrays with `spawn` or `execFile`, bypassing the system shell parsing. |
| **Path Traversal** | Root Directory Resolution Anchors | Target folders are resolved using `path.resolve` and checked with substring matching to ensure they reside strictly within the allowed directory tree. |
| **Secret Leakage** | Sandboxed Configuration Scopes | Core system API keys (e.g., `GEMINI_API_KEY`) remain strictly server-side. No client-side assets can retrieve environment flags without authorization. |
| **SQL Injection** | Parameterized Object Relation Map (ORM) | Database mutations are dispatched exclusively through **Prisma Client** parameterized query templates. |

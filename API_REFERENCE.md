# Midea Downloader - API Reference Manual

This manual details all REST API endpoints exposed by the Midea Downloader backend service, grouped by operational modules.

---

## 1. Authentication Module (`/api/auth`)

All application routes, except public configuration, require a JWT token supplied in the authorization header.

### 1.1 GET /api/auth/config
Retrieves current global authentication options.
- **Access**: Public
- **Response**: `200 OK`
  ```json
  {
    "authEnabled": true,
    "bypassAllowed": false
  }
  ```

### 1.2 POST /api/auth/login
Authenticates a user with credentials.
- **Access**: Public
- **Request Body**:
  ```json
  {
    "email": "hiteshsingh2k4@gmail.com",
    "password": "Password123"
  }
  ```
- **Response**: `200 OK`
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": "usr_9013ac",
      "name": "Hitesh Singh",
      "email": "hiteshsingh2k4@gmail.com",
      "role": "admin"
    }
  }
  ```

---

## 2. System Diagnostics Module (`/api/system`)

Monitors machine resources, database schemas, active threads, and binary compilation versions.

### 2.1 GET /api/system/diagnostics
Retrieves detailed pre-flight logs, CPU, and cluster statistics.
- **Access**: Protected (JWT Bearer Token Required)
- **Response**: `200 OK`
  ```json
  {
    "database": {
      "isRealDatabase": true,
      "provider": "postgresql",
      "connectionHealthy": true
    },
    "redis": {
      "isRealRedis": true,
      "connectionHealthy": true,
      "activeJobs": 0
    },
    "binaries": {
      "ytDlp": {
        "exists": true,
        "version": "2024.03.10"
      },
      "ffmpeg": {
        "exists": true,
        "version": "6.1.1"
      }
    },
    "browserIntegration": {
      "sessionStatus": "active"
    }
  }
  ```

### 2.2 GET /api/system/about
Retrieves build information, license models, and version controls.
- **Access**: Protected (JWT Bearer Token Required)
- **Response**: `200 OK`
  ```json
  {
    "name": "Midea Downloader",
    "version": "1.0.0-RC1",
    "buildDate": "2026-06-27T10:30:57.000Z",
    "gitCommit": "f3a2c5b",
    "environment": "production",
    "platform": "linux",
    "ytdlpVersion": "2024.03.10",
    "ffmpegVersion": "6.1.1",
    "license": "Enterprise Proprietary License (MIT-Derivative)",
    "copyright": "Copyright © 2026 Midea Group. All Rights Reserved.",
    "website": "https://midea-downloader.local",
    "changelog": "..."
  }
  ```

---

## 3. Settings Backup Center (`/api/settings`)

Allows administrator users to export and restore JSON packages securely.

### 3.1 GET /api/settings
Retrieves currently stored application preferences.
- **Access**: Protected (JWT Bearer Token Required)
- **Response**: `200 OK`
  ```json
  {
    "downloadFolder": "C:/Downloads/MideaDownloads",
    "maxConcurrentDownloads": 3,
    "defaultFormat": "video",
    "defaultQuality": "1080p",
    "firstRunCompleted": true,
    "checkUpdatesOnStartup": true,
    "launchOnStartup": false,
    "openFolderOnComplete": true,
    "minimizeToTray": false,
    "rememberWindowSize": true,
    "rememberWindowPosition": true
  }
  ```

### 3.2 PUT /api/settings
Updates the system configuration parameters.
- **Access**: Protected (JWT Bearer Token Required)
- **Request Body**: (Partial configurations supported)
  ```json
  {
    "downloadFolder": "D:/Downloads/MideaDownloads",
    "maxConcurrentDownloads": 5
  }
  ```
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "updatedSettings": { ... }
  }
  ```

### 3.3 GET /api/settings/backup/export
Generates a downloadable settings backup JSON pack.
- **Access**: Protected (JWT Bearer Token Required)
- **Response**: `200 OK`
  Provides a validated JSON attachment containing current parameters, custom channels, and task histories.

### 3.4 POST /api/settings/backup/import
Imports a settings JSON payload, performing schema validations.
- **Access**: Protected (JWT Bearer Token Required)
- **Request Body**: Standard JSON export payload.
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "importedRecordsCount": 12,
    "message": "System restored from backup successfully."
  }
  ```

---

## 4. Standard Response Formats & HTTP Code Spec

All REST controllers implement standard HTTP status indicators:

| Code | Label | Typical Usage |
| :--- | :--- | :--- |
| `200` | OK | Successful fetch, update, deletion, or calculation. |
| `201` | Created | Successfully appended new resource (e.g., download task). |
| `400` | Bad Request | Missing required body parameters or invalid format validation. |
| `401` | Unauthorized | Bearer token missing, expired, or failed verification. |
| `403` | Forbidden | User does not possess the requisite clearance levels. |
| `404` | Not Found | Target ID or endpoint directory is unregistered. |
| `500` | Internal Server Error | Handled system exception, or database query interruption. |

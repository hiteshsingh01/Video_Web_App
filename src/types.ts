export type DownloadFormat = 'mp4' | 'mp3' | 'mkv' | 'm4a' | 'wav' | 'flac' | 'aac';
export type DownloadQuality = 'best' | '2160p' | '1440p' | '1080p' | '720p' | '480p' | '360p' | 'audio-320' | 'audio-192' | 'audio-128';
export type DownloadStatus = 'idle' | 'queued' | 'downloading' | 'paused' | 'completed' | 'error';
export type MediaCategory = 'video' | 'audio' | 'playlist' | 'short' | 'live' | 'movie';

export interface DownloadItem {
  id: string;
  url: string;
  title: string;
  thumbnail: string;
  duration: string; // e.g. "12:34"
  size: number; // in bytes
  downloaded: number; // in bytes
  progress: number; // 0 to 100
  speed: number; // bytes/sec
  eta: number; // seconds
  format: DownloadFormat;
  quality: DownloadQuality;
  status: DownloadStatus;
  error?: string;
  createdAt: string;
  category: MediaCategory;
  site: string; // e.g. "youtube", "tiktok", "instagram", "twitch"
  author?: string;
}

export interface AIAnalysis {
  title: string;
  description: string;
  tags: string[];
  keywords: string[];
  thumbnailText: string;
  thumbnailPrompt: string;
  seoScore: number;
  hook: string;
  summary: string;
  transcript: string;
  chapters: { time: string; title: string }[];
  hashtags: string[];
}

export interface AnalyticsStats {
  totalCount: number;
  completedCount: number;
  activeCount: number;
  failedCount: number;
  totalBytes: number;
  speedAvg: number; // bytes/sec
  siteDistribution: { name: string; count: number; percentage: number }[];
  formatDistribution: { name: string; count: number; percentage: number }[];
  weeklyActivity: { day: string; count: number; sizeGb: number }[];
}

export interface SystemSettings {
  defaultFormat: DownloadFormat;
  defaultQuality: DownloadQuality;
  autoResume: boolean;
  maxParallelDownloads: number;
  speedLimit: number; // in KB/s, 0 = unlimited
  downloadFolder: string;
  enableNotifications: boolean;
  webhookUrl: string;
  // Phase 4.4 Desktop Release fields
  firstRunCompleted?: boolean;
  checkUpdatesOnStartup?: boolean;
  launchOnStartup?: boolean;
  openFolderOnComplete?: boolean;
  minimizeToTray?: boolean;
  rememberWindowSize?: boolean;
  rememberWindowPosition?: boolean;
}

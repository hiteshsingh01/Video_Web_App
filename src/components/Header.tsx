import React from "react";
import { Activity, Bell, HardDrive, ShieldCheck } from "lucide-react";
import { DownloadItem } from "../types";

interface HeaderProps {
  downloads: DownloadItem[];
  currentTab: string;
}

export default function Header({ downloads, currentTab }: HeaderProps) {
  const activeDownloads = downloads.filter((d) => d.status === "downloading");
  const totalSpeed = activeDownloads.reduce((acc, curr) => acc + curr.speed, 0);

  // Format speed (bytes/sec to human readable)
  const formatSpeed = (bytesPerSec: number) => {
    if (bytesPerSec === 0) return "0 B/s";
    const k = 1024;
    const sizes = ["B/s", "KB/s", "MB/s", "GB/s"];
    const i = Math.floor(Math.log(bytesPerSec) / Math.log(k));
    return parseFloat((bytesPerSec / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getTitle = () => {
    switch (currentTab) {
      case "downloader":
        return "Media Downloader";
      case "queue":
        return "Download Queue";
      case "history":
        return "Download History";
      case "ai-studio":
        return "Gemini AI Studio";
      case "analytics":
        return "System Analytics";
      case "settings":
        return "Engine Settings";
      default:
        return "Dashboard";
    }
  };

  return (
    <header id="midea-header" className="h-16 bg-[#09090B] border-b border-[#1f2937] px-8 flex items-center justify-between text-[#F9FAFB] z-10">
      <div className="flex items-center gap-3">
        <h2 className="font-sans font-semibold text-lg text-gray-100">{getTitle()}</h2>
        <span className="hidden sm:inline bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded">
          Midea Downloader
        </span>
      </div>

      <div className="flex items-center gap-6">
        {/* Real-time Bandwidth Usage */}
        {activeDownloads.length > 0 && (
          <div className="hidden md:flex items-center gap-3 bg-[#111827] border border-[#1f2937] px-4 py-1.5 rounded-xl">
            <Activity className="w-4 h-4 text-blue-400 animate-pulse" />
            <div className="text-left leading-none">
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider font-mono">Total Speed</p>
              <p className="text-xs font-bold font-mono text-blue-400">{formatSpeed(totalSpeed)}</p>
            </div>
          </div>
        )}

        {/* Disk Space Meter */}
        <div className="hidden sm:flex items-center gap-3 bg-[#111827] border border-[#1f2937] px-4 py-1.5 rounded-xl">
          <HardDrive className="w-4 h-4 text-emerald-400" />
          <div className="text-left leading-none">
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider font-mono">Cloud Storage</p>
            <p className="text-xs font-bold font-mono text-emerald-400">2.1 TB / 10 TB</p>
          </div>
        </div>

        {/* Security Indicator */}
        <div className="flex items-center gap-1 text-emerald-400 text-xs font-medium bg-emerald-500/10 px-2 py-1 rounded-lg border border-emerald-500/20">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">SSL Secure</span>
        </div>

        {/* User profile dropdown (static placeholder since we are fully client-server SaaS) */}
        <div className="flex items-center gap-3 border-l border-[#1f2937] pl-6">
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-blue-600 border border-blue-400 flex items-center justify-center font-bold text-xs text-white">
              M
            </div>
            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-[#09090B]"></div>
          </div>
          <div className="hidden xl:block text-left leading-tight">
            <p className="text-xs font-semibold text-gray-200">Midea</p>
            <p className="text-[10px] text-gray-500 font-mono">Enterprise</p>
          </div>
        </div>
      </div>
    </header>
  );
}

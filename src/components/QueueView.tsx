import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Play, Pause, X, Loader2, ListOrdered, AlertCircle, Ban, ArrowDown, Timer, RefreshCw } from "lucide-react";
import { DownloadItem } from "../types";

interface QueueViewProps {
  downloads: DownloadItem[];
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onCancel: (id: string) => void;
  onDelete: (id: string) => void;
  onNavigateToDownloader: () => void;
}

export default function QueueView({
  downloads,
  onPause,
  onResume,
  onCancel,
  onDelete,
  onNavigateToDownloader,
}: QueueViewProps) {
  // Queue items are active states: downloading, queued, paused, error (if recently failed/cancelled)
  const activeItems = downloads.filter((d) => d.status !== "completed");

  // Format bytes to human readable format
  const formatBytes = (bytes: number, decimals = 1) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  // Format speed
  const formatSpeed = (bytesPerSec: number) => {
    if (bytesPerSec === 0) return "0 B/s";
    const k = 1024;
    const sizes = ["B/s", "KB/s", "MB/s", "GB/s"];
    const i = Math.floor(Math.log(bytesPerSec) / Math.log(k));
    return parseFloat((bytesPerSec / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  // Format ETA
  const formatEta = (seconds: number) => {
    if (seconds <= 0 || !isFinite(seconds)) return "--:--";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) {
      return `${h}h ${m}m`;
    }
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 text-[#F9FAFB]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ListOrdered className="w-5 h-5 text-blue-400" />
          <h3 className="text-xl font-sans font-semibold">Active Downloads Queue</h3>
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-400 font-mono">
          <span>Total Queued: <strong className="text-blue-400">{activeItems.length}</strong></span>
          <span className="text-gray-600">|</span>
          <span>Max Parallel: <strong className="text-emerald-400">3</strong></span>
        </div>
      </div>

      {activeItems.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-[#18181B] border border-[#27272A] rounded-2xl p-12 text-center space-y-4"
        >
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto text-blue-400">
            <ListOrdered className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h4 className="text-base font-semibold text-gray-200">The queue is empty</h4>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1">
              Your active download pipeline is clear. Tap the link button to queue up some fresh media files.
            </p>
          </div>
          <button
            onClick={onNavigateToDownloader}
            className="bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs py-2 px-4 rounded-xl transition-all duration-300 shadow-md shadow-blue-500/10 cursor-pointer"
          >
            Add New Download
          </button>
        </motion.div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {activeItems.map((item) => (
              <motion.div
                key={item.id}
                id={`queue-${item.id}`}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3 }}
                className="bg-[#18181B] border border-[#27272A] hover:border-[#3f3f46] rounded-2xl p-5 shadow-lg relative overflow-hidden backdrop-blur-md transition-all duration-300"
              >
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  {/* Title & Info */}
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="relative w-16 h-12 rounded-lg bg-[#111827] overflow-hidden border border-[#27272A] flex-shrink-0">
                      <img
                        referrerPolicy="no-referrer"
                        src={item.thumbnail}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute bottom-1 right-1 bg-black/80 text-[9px] px-1 rounded text-gray-300 font-mono">
                        {item.duration}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0 leading-tight">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="bg-[#09090B] border border-[#27272A] text-[9px] font-mono font-bold text-gray-400 uppercase tracking-widest px-1.5 py-0.5 rounded">
                          {item.site}
                        </span>
                        <span className="bg-blue-500/10 text-blue-400 text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border border-blue-500/20">
                          {item.format} â€¢ {item.quality}
                        </span>
                        {item.status === "downloading" && (
                          <span className="bg-blue-500/20 text-blue-300 text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border border-blue-500/30 animate-pulse flex items-center gap-1">
                            <ArrowDown className="w-2.5 h-2.5 animate-bounce" /> downloading
                          </span>
                        )}
                        {item.status === "queued" && (
                          <span className="bg-amber-500/10 text-amber-400 text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border border-amber-500/20">
                            queued
                          </span>
                        )}
                        {item.status === "paused" && (
                          <span className="bg-gray-500/10 text-gray-400 text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border border-gray-500/20">
                            paused
                          </span>
                        )}
                        {item.status === "error" && (
                          <span className="bg-red-500/10 text-red-400 text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border border-red-500/20">
                            failed
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-sans font-semibold text-gray-100 truncate pr-4">
                        {item.title}
                      </h4>
                      <p className="text-[10px] text-gray-500 truncate mt-0.5 font-mono">
                        by {item.author || "Unknown Creator"} | {item.url}
                      </p>
                    </div>
                  </div>

                  {/* Speed stats / ETA */}
                  {item.status === "downloading" && (
                    <div className="flex md:flex-col lg:flex-row items-center gap-4 text-xs font-mono text-gray-400 flex-shrink-0">
                      <div className="flex items-center gap-1">
                        <ArrowDown className="w-3.5 h-3.5 text-blue-400 animate-bounce" />
                        <span className="font-bold text-gray-200">{formatSpeed(item.speed)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Timer className="w-3.5 h-3.5 text-blue-400" />
                        <span>ETA {formatEta(item.eta)}</span>
                      </div>
                    </div>
                  )}

                  {/* Actions Controls */}
                  <div className="flex items-center gap-2 flex-shrink-0 ml-auto md:ml-0">
                    {item.status === "downloading" ? (
                      <button
                        onClick={() => onPause(item.id)}
                        className="bg-[#111827] hover:bg-[#1f2937] border border-[#27272A] hover:border-gray-500 p-2 rounded-lg text-gray-400 hover:text-white transition-all cursor-pointer"
                        title="Pause Download"
                      >
                        <Pause className="w-4 h-4" />
                      </button>
                    ) : item.status === "paused" ? (
                      <button
                        onClick={() => onResume(item.id)}
                        className="bg-[#111827] hover:bg-blue-600 border border-[#27272A] hover:border-blue-500 p-2 rounded-lg text-gray-400 hover:text-white transition-all cursor-pointer"
                        title="Resume Download"
                      >
                        <Play className="w-4 h-4 fill-current" />
                      </button>
                    ) : null}

                    {item.status === "error" ? (
                      <button
                        onClick={() => onCancel(item.id)} // Re-queue
                        className="bg-[#111827] hover:bg-blue-600 border border-[#27272A] p-2 rounded-lg text-gray-400 hover:text-white transition-all cursor-pointer"
                        title="Retry Download"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={() => onCancel(item.id)}
                        className="bg-[#111827] hover:bg-red-950/40 border border-[#27272A] hover:border-red-500 p-2 rounded-lg text-gray-400 hover:text-red-400 transition-all cursor-pointer"
                        title="Cancel / Fail Download"
                      >
                        <Ban className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      onClick={() => onDelete(item.id)}
                      className="bg-[#111827] hover:bg-red-950/40 border border-[#27272A] hover:border-red-500 p-2 rounded-lg text-gray-400 hover:text-red-400 transition-all cursor-pointer"
                      title="Remove from queue"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar & Size */}
                <div className="mt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-gray-500">
                    <div className="flex gap-2">
                      <span>Progress: <strong className="text-gray-300">{item.progress}%</strong></span>
                      <span>â€¢</span>
                      <span>Size: <strong className="text-gray-300">{formatBytes(item.downloaded)} / {formatBytes(item.size)}</strong></span>
                    </div>
                  </div>
                  <div className="w-full h-2 bg-[#111827] rounded-full overflow-hidden border border-[#27272A]">
                    <motion.div
                      className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${item.progress}%` }}
                      transition={{ duration: 0.1 }}
                    />
                  </div>
                </div>

                {/* Error status indicator */}
                {item.error && (
                  <div className="mt-3 bg-red-500/10 border border-red-500/20 text-red-400 px-3 py-2 rounded-xl text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>Error: {item.error}</span>
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

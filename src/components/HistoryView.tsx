import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, Trash, DownloadCloud, CheckCircle, ExternalLink, RefreshCw, FolderOpen, AlertCircle, Youtube, HelpCircle } from "lucide-react";
import { DownloadItem } from "../types";

interface HistoryViewProps {
  downloads: DownloadItem[];
  onDelete: (id: string) => void;
  onClearCompleted: () => void;
  onNavigateToDownloader: () => void;
}

export default function HistoryView({
  downloads,
  onDelete,
  onClearCompleted,
  onNavigateToDownloader,
}: HistoryViewProps) {
  const [search, setSearch] = useState("");
  const [filterPlatform, setFilterPlatform] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");

  const completedItems = downloads.filter((d) => d.status === "completed");

  const filteredItems = completedItems.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.url.toLowerCase().includes(search.toLowerCase()) ||
      (item.author && item.author.toLowerCase().includes(search.toLowerCase()));

    const matchesPlatform = filterPlatform === "all" || item.site === filterPlatform;
    const matchesCategory = filterCategory === "all" || item.category === filterCategory;

    return matchesSearch && matchesPlatform && matchesCategory;
  });

  const formatBytes = (bytes: number, decimals = 1) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  const getPlatformIcon = (site: string) => {
    switch (site) {
      case "youtube":
        return <Youtube className="w-4 h-4 text-red-500" />;
      default:
        return <ExternalLink className="w-4 h-4 text-gray-400" />;
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 text-[#F9FAFB]">
      {/* View Header with Clear Action */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-sans font-semibold flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-emerald-400" /> Finished Downloads
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            Completed, packaged and assembled media files hosted in high-speed cloud partitions.
          </p>
        </div>
        {completedItems.length > 0 && (
          <button
            onClick={onClearCompleted}
            className="text-xs font-semibold bg-[#111827] hover:bg-red-950/40 border border-[#27272A] hover:border-red-500/30 text-gray-400 hover:text-red-400 px-4 py-2 rounded-xl transition-all duration-300 flex items-center gap-2 cursor-pointer"
          >
            <Trash className="w-3.5 h-3.5" /> Clear History Logs
          </button>
        )}
      </div>

      {/* Filter and Search Panel */}
      <div className="bg-[#18181B] border border-[#27272A] p-4 rounded-2xl grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Search Input */}
        <div className="relative md:col-span-2">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Search completed logs by title, creator, or url..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#111827] border border-[#27272A] rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-300 placeholder-gray-500"
          />
        </div>

        {/* Platform Dropdown */}
        <div>
          <select
            value={filterPlatform}
            onChange={(e) => setFilterPlatform(e.target.value)}
            className="w-full bg-[#111827] border border-[#27272A] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-400 font-medium"
          >
            <option value="all">All Sources (Platforms)</option>
            <option value="youtube">YouTube</option>
            <option value="vimeo">Vimeo</option>
            <option value="soundcloud">Soundcloud</option>
            <option value="tiktok">TikTok</option>
            <option value="twitch">Twitch</option>
            <option value="custom">Direct Websites</option>
          </select>
        </div>

        {/* Category Dropdown */}
        <div>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="w-full bg-[#111827] border border-[#27272A] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-400 font-medium"
          >
            <option value="all">All Formats (Video/Audio)</option>
            <option value="video">Standard Video</option>
            <option value="audio">Standard Audio</option>
            <option value="short">Short Clips / Reels</option>
            <option value="playlist">Full Playlists</option>
            <option value="live">Stream Recordings</option>
          </select>
        </div>
      </div>

      {/* History List */}
      {completedItems.length === 0 ? (
        <div className="bg-[#18181B] border border-[#27272A] rounded-2xl p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto text-emerald-400 animate-pulse">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-base font-semibold text-gray-200 font-sans">No completed downloads</h4>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1">
              Your historical log is completely empty. Start a download to see completed items compiled here.
            </p>
          </div>
          <button
            onClick={onNavigateToDownloader}
            className="bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs py-2 px-4 rounded-xl transition-all duration-300 shadow-md shadow-blue-500/10 cursor-pointer"
          >
            Launch Downloader
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-[#18181B] border border-[#27272A] rounded-2xl p-12 text-center text-gray-400 text-xs">
          <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
          No results match your active search filters. Try clearing some queries.
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {filteredItems.map((item) => (
              <motion.div
                key={item.id}
                id={`history-${item.id}`}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-[#18181B] border border-[#27272A] hover:border-[#3a3a3d] p-4 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-all duration-300"
              >
                {/* File Details */}
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="relative w-16 h-12 rounded-lg bg-[#111827] overflow-hidden border border-[#27272A] flex-shrink-0">
                    <img
                      referrerPolicy="no-referrer"
                      src={item.thumbnail}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-1 right-1 bg-black/80 text-[8px] px-1 rounded text-gray-300 font-mono">
                      {item.duration}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0 leading-tight">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="bg-[#09090B] border border-[#27272A] text-[9px] font-mono font-bold text-gray-400 uppercase tracking-widest px-1.5 py-0.5 rounded flex items-center gap-1">
                        {getPlatformIcon(item.site)}
                        <span>{item.site}</span>
                      </span>
                      <span className="bg-emerald-500/10 text-emerald-400 text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border border-emerald-500/20">
                        {item.format} â€¢ {item.quality}
                      </span>
                      <span className="text-[10px] text-gray-500 font-mono">
                        {formatBytes(item.size)}
                      </span>
                    </div>
                    <h4 className="text-sm font-sans font-semibold text-gray-200 truncate pr-4">
                      {item.title}
                    </h4>
                    <p className="text-[10px] text-gray-500 truncate mt-0.5 font-mono">
                      by {item.author || "Unknown Creator"} | Saved on {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Right Side Buttons */}
                <div className="flex items-center gap-2 flex-shrink-0 ml-auto md:ml-0">
                  {/* Real Dynamic File Download Trigger */}
                  <a
                    href={`/api/downloads/${item.id}/file?token=${encodeURIComponent(localStorage.getItem("zarek_token") || "")}`}
                    download
                    className="bg-emerald-600 hover:bg-emerald-500 hover:shadow-lg hover:shadow-emerald-500/10 text-white text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition-all duration-300 cursor-pointer"
                  >
                    <DownloadCloud className="w-3.5 h-3.5" />
                    <span>Download File</span>
                  </a>

                  <button
                    onClick={() => onDelete(item.id)}
                    className="bg-[#111827] hover:bg-red-950/40 border border-[#27272A] hover:border-red-500 p-2 rounded-lg text-gray-400 hover:text-red-400 transition-all cursor-pointer"
                    title="Delete record"
                  >
                    <Trash className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

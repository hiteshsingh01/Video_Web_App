import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Link as LinkIcon, 
  Layers, 
  Sliders, 
  CheckSquare, 
  Music, 
  Video, 
  Youtube, 
  Eye, 
  Image as ImageIcon, 
  FileText, 
  Sparkles, 
  Check, 
  ChevronRight, 
  Play, 
  AlertCircle, 
  List, 
  User, 
  Calendar, 
  Clock, 
  Download, 
  Search, 
  Plus, 
  X, 
  ChevronDown, 
  Flame, 
  Globe, 
  ThumbsUp,
  SlidersHorizontal
} from "lucide-react";
import { DownloadFormat, DownloadQuality } from "../types";

interface DownloaderViewProps {
  onAddDownload: (url: string, format: DownloadFormat, quality: DownloadQuality) => void;
  onNavigateToQueue: () => void;
}

const DEMO_LINKS = [
  { label: "YouTube Video", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", type: "youtube" },
  { label: "Vimeo Timelapse", url: "https://vimeo.com/76979871", type: "vimeo" },
  { label: "SoundCloud Track", url: "https://soundcloud.com/daft-punk-official/get-lucky", type: "soundcloud" },
  { label: "TikTok Viral Clip", url: "https://www.tiktok.com/@khaby.lame/video/7000000000", type: "tiktok" },
];

export default function DownloaderView({ onAddDownload, onNavigateToQueue }: DownloaderViewProps) {
  const [url, setUrl] = useState("");
  const [format, setFormat] = useState<DownloadFormat>("mp4");
  const [quality, setQuality] = useState<DownloadQuality>("1080p");
  const [batchMode, setBatchMode] = useState(false);
  const [batchUrls, setBatchUrls] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Platform and metadata state
  const [detecting, setDetecting] = useState(false);
  const [extractingMeta, setExtractingMeta] = useState(false);
  const [platformInfo, setPlatformInfo] = useState<any>(null);
  const [metaData, setMetaData] = useState<any>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Playlist/Channel handling state
  const [selectedPlaylistItems, setSelectedPlaylistItems] = useState<string[]>([]);
  const [searchFilter, setSearchFilter] = useState("");
  const [playlistAction, setPlaylistAction] = useState<"all" | "selected">("all");

  // Download features checklist
  const [downloadThumbnail, setDownloadThumbnail] = useState(true);
  const [downloadSubtitles, setDownloadSubtitles] = useState(false);
  const [embedMetadata, setEmbedMetadata] = useState(true);
  const [detectPlaylist, setDetectPlaylist] = useState(true);

  // Automatically fetch platform info when URL changes
  useEffect(() => {
    if (!url || !url.startsWith("http")) {
      setPlatformInfo(null);
      setMetaData(null);
      setAnalysisError(null);
      return;
    }

    const delayDebounceFn = setTimeout(() => {
      handleDetectPlatform(url);
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [url]);

  const handleDetectPlatform = async (targetUrl: string) => {
    setDetecting(true);
    setAnalysisError(null);
    try {
      const token = localStorage.getItem("zarek_token");
      const res = await fetch("/api/platform/detect", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token || ""}`
        },
        body: JSON.stringify({ url: targetUrl }),
      });
      if (res.ok) {
        const data = await res.json();
        setPlatformInfo(data);
        
        // Auto scrape metadata if configured (Default is true)
        if (data.isSupported && data.platform !== "invalid") {
          handleExtractMetadata(targetUrl, data.contentType === "Playlist" || data.contentType === "Channel");
        }
      }
    } catch (err: any) {
      console.warn("Platform detection failed:", err.message);
    } finally {
      setDetecting(false);
    }
  };

  const handleExtractMetadata = async (targetUrl: string, forcePlaylist: boolean = false) => {
    setExtractingMeta(true);
    setAnalysisError(null);
    setMetaData(null);
    try {
      const token = localStorage.getItem("zarek_token");
      const res = await fetch("/api/platform/metadata", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token || ""}`
        },
        body: JSON.stringify({ url: targetUrl, isPlaylistOrChannel: forcePlaylist }),
      });
      
      const data = await res.json();
      if (res.ok) {
        setMetaData(data);
        if (data.isPlaylist && data.entries) {
          // Default: check all items
          setSelectedPlaylistItems(data.entries.map((e: any) => e.id));
        }
      } else {
        setAnalysisError(data.error || "Failed to parse platform stream tags.");
      }
    } catch (err: any) {
      setAnalysisError(err.message || "Network exception. Please check server status.");
    } finally {
      setExtractingMeta(false);
    }
  };

  // Switch format defaults
  const handleCategoryChange = (cat: "video" | "audio") => {
    if (cat === "audio") {
      setFormat("mp3");
      setQuality("audio-320");
    } else {
      setFormat("mp4");
      setQuality("1080p");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // In batch mode
    if (batchMode) {
      const urlsToProcess = batchUrls
        .split("\n")
        .map((u) => u.trim())
        .filter((u) => u.length > 0);

      if (urlsToProcess.length === 0) return;
      setIsSubmitting(true);
      for (const singleUrl of urlsToProcess) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        onAddDownload(singleUrl, format, quality);
      }
      setIsSubmitting(false);
      setBatchUrls("");
      onNavigateToQueue();
      return;
    }

    // In normal single mode
    const targetUrl = url.trim();
    if (!targetUrl) return;

    setIsSubmitting(true);

    try {
      if (metaData?.isPlaylist) {
        // If it's a playlist/channel and they selected specific videos
        const itemsToDownload = playlistAction === "all" 
          ? metaData.entries 
          : metaData.entries.filter((e: any) => selectedPlaylistItems.includes(e.id));

        for (const item of itemsToDownload) {
          if (item.url) {
            await new Promise((resolve) => setTimeout(resolve, 200));
            onAddDownload(item.url, format, quality);
          }
        }
      } else {
        // Single video
        onAddDownload(targetUrl, format, quality);
      }

      setUrl("");
      setMetaData(null);
      setPlatformInfo(null);
      onNavigateToQueue();
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Render platform style badge
  const renderPlatformBadge = (info: any) => {
    if (!info || info.platform === "invalid" || !info.isSupported) return null;

    let bgClass = "bg-gray-500/10 border-gray-500/20 text-gray-400";
    let icon = <Globe className="w-3.5 h-3.5" />;

    switch (info.platform) {
      case "youtube":
        bgClass = "bg-red-500/10 border-red-500/20 text-red-400";
        icon = <Youtube className="w-3.5 h-3.5" />;
        break;
      case "vimeo":
        bgClass = "bg-sky-500/10 border-sky-500/20 text-sky-400";
        icon = <Video className="w-3.5 h-3.5" />;
        break;
      case "tiktok":
        bgClass = "bg-teal-500/10 border-teal-500/20 text-teal-400";
        icon = <Layers className="w-3.5 h-3.5" />;
        break;
      case "instagram":
        bgClass = "bg-pink-500/10 border-pink-500/20 text-pink-400";
        icon = <Sparkles className="w-3.5 h-3.5" />;
        break;
      case "facebook":
        bgClass = "bg-blue-600/10 border-blue-600/20 text-blue-400";
        icon = <Video className="w-3.5 h-3.5" />;
        break;
      case "twitter":
        bgClass = "bg-gray-100/10 border-gray-100/20 text-gray-200";
        icon = <SlidersHorizontal className="w-3.5 h-3.5" />;
        break;
      case "reddit":
        bgClass = "bg-orange-500/10 border-orange-500/20 text-orange-400";
        icon = <Flame className="w-3.5 h-3.5" />;
        break;
      case "soundcloud":
        bgClass = "bg-orange-600/10 border-orange-600/20 text-orange-400";
        icon = <Music className="w-3.5 h-3.5" />;
        break;
      case "twitch":
        bgClass = "bg-purple-500/10 border-purple-500/20 text-purple-400";
        icon = <SlidersHorizontal className="w-3.5 h-3.5" />;
        break;
    }

    return (
      <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${bgClass}`}>
        {icon}
        <span>{info.displayName}</span>
        <span className="w-1 h-1 rounded-full bg-current opacity-40 mx-0.5" />
        <span className="opacity-80 text-[10px] uppercase font-mono tracking-wider">{info.contentType}</span>
      </div>
    );
  };

  // Toggle playlist entry checking
  const handleTogglePlaylistItem = (id: string) => {
    if (selectedPlaylistItems.includes(id)) {
      setSelectedPlaylistItems(selectedPlaylistItems.filter((item) => item !== id));
    } else {
      setSelectedPlaylistItems([...selectedPlaylistItems, id]);
    }
  };

  // Toggle master select
  const handleToggleSelectAll = (entries: any[]) => {
    if (selectedPlaylistItems.length === entries.length) {
      setSelectedPlaylistItems([]);
    } else {
      setSelectedPlaylistItems(entries.map((e) => e.id));
    }
  };

  const filteredPlaylistEntries = metaData?.isPlaylist 
    ? metaData.entries.filter((e: any) => e.title.toLowerCase().includes(searchFilter.toLowerCase()))
    : [];

  return (
    <div className="max-w-4xl mx-auto space-y-8 text-[#F9FAFB]" id="downloader-view">
      {/* Title Hero Banner */}
      <div className="text-center space-y-4">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 px-3 py-1.5 rounded-full text-xs font-semibold text-blue-400 font-mono"
        >
          <Sparkles className="w-3.5 h-3.5" /> Enterprise Multi-Platform Engine Active
        </motion.div>
        <h1 className="text-4xl font-sans font-bold tracking-tight bg-gradient-to-r from-white via-gray-100 to-gray-400 bg-clip-text text-transparent">
          Midea Multi-Platform Downloader
        </h1>
        <p className="text-sm text-gray-400 max-w-xl mx-auto">
          Input any URL from YouTube, TikTok, Instagram, SoundCloud, Reddit or Vimeo. Our smart engines instantly map formats, profiles, and bypass restrictions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Downloader Card */}
        <div className="lg:col-span-2 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-[#18181B] border border-[#27272A] rounded-2xl p-6 shadow-2xl relative overflow-hidden backdrop-blur-md"
          >
            {/* Soft decorative background glow */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full filter blur-2xl -mr-10 -mt-10" />

            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <LinkIcon className="w-5 h-5 text-blue-400" />
                <h3 className="text-lg font-sans font-semibold">Media Link</h3>
              </div>
              <div className="flex bg-[#111827] border border-[#1f2937] p-1 rounded-xl">
                <button
                  onClick={() => {
                    setBatchMode(false);
                    setMetaData(null);
                    setPlatformInfo(null);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all duration-300 ${
                    !batchMode ? "bg-blue-600 text-white shadow-md shadow-blue-600/10" : "text-gray-400 hover:text-white"
                  }`}
                >
                  Single URL
                </button>
                <button
                  onClick={() => {
                    setBatchMode(true);
                    setMetaData(null);
                    setPlatformInfo(null);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all duration-300 ${
                    batchMode ? "bg-blue-600 text-white shadow-md shadow-blue-600/10" : "text-gray-400 hover:text-white"
                  }`}
                >
                  Batch Download
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {!batchMode ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider font-mono">
                      Target URL
                    </label>
                    {renderPlatformBadge(platformInfo)}
                  </div>
                  <div className="relative">
                    <input
                      type="url"
                      placeholder="Paste link here..."
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      className="w-full bg-[#111827] border border-[#27272A] rounded-xl pl-4 pr-32 py-3 text-sm focus:outline-none focus:border-blue-500 text-[#F9FAFB] placeholder-gray-500 transition-all font-mono"
                      required={!batchMode}
                    />
                    <div className="absolute right-2 top-1.5 flex items-center gap-1.5">
                      {url && !metaData && !detecting && !extractingMeta && (
                        <button
                          type="button"
                          onClick={() => handleExtractMetadata(url)}
                          className="bg-blue-600/20 hover:bg-blue-600/40 text-blue-400 border border-blue-500/20 text-[10px] font-semibold px-3 py-1.5 rounded-lg transition-all font-mono"
                        >
                          Analyze
                        </button>
                      )}
                      {(detecting || extractingMeta) && (
                        <div className="flex items-center gap-1 bg-blue-950/40 border border-blue-900/30 px-3 py-1.5 rounded-lg">
                          <div className="w-3.5 h-3.5 border-2 border-blue-400/30 border-t-blue-400 rounded-full animate-spin" />
                          <span className="text-[10px] text-blue-400 font-bold font-mono">Parsing</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider font-mono">
                    Paste Multiple URLs (One per line)
                  </label>
                  <textarea
                    placeholder="https://www.youtube.com/watch?v=dQw4w9WgXcQ&#10;https://vimeo.com/76979871"
                    rows={4}
                    value={batchUrls}
                    onChange={(e) => setBatchUrls(e.target.value)}
                    className="w-full bg-[#111827] border border-[#27272A] rounded-xl p-4 text-xs focus:outline-none focus:border-blue-500 text-[#F9FAFB] placeholder-gray-500 transition-all font-mono leading-relaxed"
                    required={batchMode}
                  />
                </div>
              )}

              {/* Suggestions quick tap */}
              {!url && !batchUrls && (
                <div className="space-y-2 animate-fade-in">
                  <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider font-mono">Quick test presets</p>
                  <div className="flex flex-wrap gap-2">
                    {DEMO_LINKS.map((demo, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setBatchMode(false);
                          setUrl(demo.url);
                        }}
                        className="text-xs bg-[#111827] hover:bg-[#1f2937] border border-[#27272A] text-gray-300 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all duration-300 cursor-pointer"
                      >
                        {demo.type === "youtube" && <Youtube className="w-3.5 h-3.5 text-red-500" />}
                        {demo.type === "vimeo" && <Video className="w-3.5 h-3.5 text-blue-400" />}
                        {demo.type === "soundcloud" && <Music className="w-3.5 h-3.5 text-orange-400" />}
                        {demo.type === "tiktok" && <Layers className="w-3.5 h-3.5 text-teal-400" />}
                        <span>{demo.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Error Status Overlay - No raw stack traces */}
              {analysisError && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-start gap-3"
                >
                  <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-red-400 uppercase tracking-wide">Analysis Blocked</h4>
                    <p className="text-xs text-gray-300 mt-1">{analysisError}</p>
                    <div className="mt-3 flex items-center gap-2">
                      <span className="text-[9px] font-mono text-gray-500">SUGGESTION:</span>
                      <span className="text-[9px] font-mono text-gray-300 bg-red-950/20 px-1.5 py-0.5 rounded">Check link privacy or region restrictions.</span>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* SINGLE ITEM PREVIEW PANEL */}
              {metaData && !metaData.isPlaylist && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-[#111827] border border-[#27272A] rounded-xl p-4 space-y-4"
                >
                  <div className="flex gap-4">
                    {/* Thumbnail Frame */}
                    <div className="w-32 h-20 bg-[#18181B] rounded-lg overflow-hidden relative border border-[#27272A]/80 flex-shrink-0 shadow-inner">
                      {metaData.thumbnail ? (
                        <img 
                          src={metaData.thumbnail} 
                          alt="Thumbnail" 
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover" 
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-600">
                          <ImageIcon className="w-6 h-6" />
                        </div>
                      )}
                      <div className="absolute bottom-1 right-1 bg-black/80 px-1 py-0.2 text-[9px] rounded font-mono font-bold text-gray-300">
                        {metaData.duration}
                      </div>
                    </div>

                    {/* Metadata Content */}
                    <div className="flex-1 min-w-0 space-y-1">
                      <h4 className="text-sm font-bold text-gray-100 truncate line-clamp-2 leading-tight" title={metaData.title}>
                        {metaData.title}
                      </h4>
                      <p className="text-xs text-blue-400 flex items-center gap-1 font-semibold truncate">
                        <User className="w-3 h-3" /> {metaData.author}
                      </p>
                      
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-mono text-gray-500 pt-1">
                        {metaData.uploadDate && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> {metaData.uploadDate}
                          </span>
                        )}
                        {metaData.codec && (
                          <span className="bg-gray-800/40 px-1.5 py-0.5 rounded uppercase font-bold text-[9px]">
                            {metaData.codec.split('.')[0]}
                          </span>
                        )}
                        {metaData.hdr && (
                          <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.2 rounded font-bold text-[8px] tracking-wide">
                            HDR
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* PLAYLIST / CHANNEL PREVIEW PANEL */}
              {metaData && metaData.isPlaylist && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-[#111827] border border-[#27272A] rounded-xl p-4 space-y-4"
                >
                  {/* Playlist header */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#27272A]/60 pb-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
                        <List className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold font-mono text-gray-400 uppercase tracking-wider">
                          {platformInfo?.contentType === "Channel" ? "Channel Archive" : "Playlist Found"}
                        </h4>
                        <h3 className="text-sm font-bold text-gray-100 mt-0.5">{metaData.title}</h3>
                      </div>
                    </div>

                    <div className="flex bg-[#18181B] border border-[#27272A] p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setPlaylistAction("all")}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider font-mono transition-all duration-300 ${
                          playlistAction === "all" ? "bg-blue-600 text-white shadow" : "text-gray-400 hover:text-white"
                        }`}
                      >
                        All ({metaData.videoCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlaylistAction("selected")}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider font-mono transition-all duration-300 ${
                          playlistAction === "selected" ? "bg-blue-600 text-white shadow" : "text-gray-400 hover:text-white"
                        }`}
                      >
                        Selected ({selectedPlaylistItems.length})
                      </button>
                    </div>
                  </div>

                  {/* Playlist searchable list */}
                  {playlistAction === "selected" && (
                    <div className="space-y-3 animate-fade-in">
                      <div className="relative">
                        <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-500" />
                        <input
                          type="text"
                          placeholder="Search videos inside playlist..."
                          value={searchFilter}
                          onChange={(e) => setSearchFilter(e.target.value)}
                          className="w-full bg-[#18181B] border border-[#27272A] rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-300"
                        />
                      </div>

                      {/* Header Controls */}
                      <div className="flex justify-between items-center px-1">
                        <button
                          type="button"
                          onClick={() => handleToggleSelectAll(metaData.entries)}
                          className="text-[10px] font-bold font-mono text-blue-400 hover:text-blue-300 flex items-center gap-1"
                        >
                          {selectedPlaylistItems.length === metaData.entries.length ? "Deselect All" : "Select All"}
                        </button>
                        <span className="text-[10px] font-mono text-gray-500">
                          Showing {filteredPlaylistEntries.length} of {metaData.entries.length} items
                        </span>
                      </div>

                      {/* Video List */}
                      <div className="max-h-60 overflow-y-auto divide-y divide-[#27272A]/40 pr-1 space-y-1 scrollbar-thin">
                        {filteredPlaylistEntries.map((entry: any, index: number) => {
                          const isChecked = selectedPlaylistItems.includes(entry.id);
                          return (
                            <div 
                              key={entry.id} 
                              onClick={() => handleTogglePlaylistItem(entry.id)}
                              className="flex items-center gap-3 p-2 hover:bg-[#18181B]/40 rounded-xl transition-all cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {}} // handled by parent div click
                                className="w-4 h-4 rounded text-blue-600 bg-gray-900 border-gray-700 focus:ring-blue-500 focus:ring-2"
                              />
                              <div className="w-16 h-10 bg-gray-950 rounded overflow-hidden flex-shrink-0 border border-gray-800">
                                {entry.thumbnail ? (
                                  <img 
                                    src={entry.thumbnail} 
                                    alt="" 
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-gray-700">
                                    <Video className="w-4 h-4" />
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs text-gray-300 font-medium truncate leading-tight">{entry.title}</p>
                                <p className="text-[10px] text-gray-500 mt-0.5 flex items-center gap-1 font-mono">
                                  <Clock className="w-3 h-3" /> {entry.duration}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Format & Quality options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider font-mono">Format</label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleCategoryChange("video")}
                        className={`text-[10px] px-2 py-0.5 rounded border ${
                          format === "mp4" || format === "mkv"
                            ? "bg-blue-500/10 border-blue-500/20 text-blue-400 font-bold"
                            : "border-transparent text-gray-500"
                        }`}
                      >
                        Video
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCategoryChange("audio")}
                        className={`text-[10px] px-2 py-0.5 rounded border ${
                          format === "mp3" || format === "m4a" || format === "wav"
                            ? "bg-blue-500/10 border-blue-500/20 text-blue-400 font-bold"
                            : "border-transparent text-gray-500"
                        }`}
                      >
                        Audio
                      </button>
                    </div>
                  </div>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as DownloadFormat)}
                    className="w-full bg-[#111827] border border-[#27272A] rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-gray-300 font-mono"
                  >
                    <option value="mp4">MP4 Video (.mp4)</option>
                    <option value="mkv">MKV Quality Video (.mkv)</option>
                    <option value="mp3">MP3 High Bitrate Audio (.mp3)</option>
                    <option value="m4a">M4A Standard Audio (.m4a)</option>
                    <option value="wav">WAV Lossless Audio (.wav)</option>
                    <option value="flac">FLAC Audio (.flac)</option>
                    <option value="aac">AAC Compressed Audio (.aac)</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider font-mono">Quality Mode</label>
                  <select
                    value={quality}
                    onChange={(e) => setQuality(e.target.value as DownloadQuality)}
                    className="w-full bg-[#111827] border border-[#27272A] rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-gray-300 font-mono"
                  >
                    <option value="best">Best Quality Available (Auto)</option>
                    <option value="2160p">2160p Ultra HD (4K)</option>
                    <option value="1440p">1440p Quad HD (2K)</option>
                    <option value="1080p">1080p Full HD</option>
                    <option value="720p">720p HD Ready</option>
                    <option value="480p">480p Standard Quality</option>
                    <option value="360p">360p Web Optimized</option>
                    <option value="audio-320">320kbps Extreme (Audio)</option>
                    <option value="audio-192">192kbps High (Audio)</option>
                    <option value="audio-128">128kbps Standard (Audio)</option>
                  </select>
                </div>
              </div>

              {/* Action Button */}
              <button
                type="submit"
                disabled={isSubmitting || detecting || extractingMeta || (batchMode && !batchUrls) || (!batchMode && !url)}
                className="w-full bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold py-3 px-6 rounded-xl shadow-lg shadow-blue-500/20 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Allocating Server Streams...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>
                      {metaData?.isPlaylist 
                        ? (playlistAction === "all" ? `Download Entire Playlist (${metaData.videoCount} items)` : `Download Selected Items (${selectedPlaylistItems.length} items)`)
                        : "Start Cloud Download"
                      }
                    </span>
                  </>
                )}
              </button>
            </form>
          </motion.div>
        </div>

        {/* Features Checklist / Sidebar Column */}
        <div className="space-y-6">
          {/* Quick Engine Configuration */}
          <div className="bg-[#18181B] border border-[#27272A] rounded-2xl p-6 shadow-xl relative overflow-hidden backdrop-blur-md">
            <div className="flex items-center gap-3 mb-4">
              <Sliders className="w-5 h-5 text-blue-400" />
              <h3 className="text-sm font-sans font-semibold text-gray-200">Engine Modules</h3>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-3 p-2 hover:bg-[#111827]/40 rounded-xl transition-all duration-300">
                <input
                  type="checkbox"
                  id="chk-thumb"
                  checked={downloadThumbnail}
                  onChange={(e) => setDownloadThumbnail(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-blue-500"
                />
                <div>
                  <label htmlFor="chk-thumb" className="text-xs font-semibold text-gray-300 cursor-pointer flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5 text-blue-400" /> Pull HD Thumbnail
                  </label>
                  <p className="text-[10px] text-gray-500">Injects high resolution thumbnails into final files.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2 hover:bg-[#111827]/40 rounded-xl transition-all duration-300">
                <input
                  type="checkbox"
                  id="chk-sub"
                  checked={downloadSubtitles}
                  disabled={platformInfo?.platform && platformInfo.platform !== "youtube"}
                  onChange={(e) => setDownloadSubtitles(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-blue-500 disabled:opacity-40"
                />
                <div className={platformInfo?.platform && platformInfo.platform !== "youtube" ? "opacity-40" : ""}>
                  <label htmlFor="chk-sub" className="text-xs font-semibold text-gray-300 cursor-pointer flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-purple-400" /> Auto-Extract Subtitles
                  </label>
                  <p className="text-[10px] text-gray-500">Downloads closed captions in SRT format (YouTube only).</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2 hover:bg-[#111827]/40 rounded-xl transition-all duration-300">
                <input
                  type="checkbox"
                  id="chk-meta"
                  checked={embedMetadata}
                  onChange={(e) => setEmbedMetadata(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-blue-500"
                />
                <div>
                  <label htmlFor="chk-meta" className="text-xs font-semibold text-gray-300 cursor-pointer flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-indigo-400" /> Embed Media Tags
                  </label>
                  <p className="text-[10px] text-gray-500">Auto-writes ID3v2 metadata (Uploader, Date) into media headers.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2 hover:bg-[#111827]/40 rounded-xl transition-all duration-300">
                <input
                  type="checkbox"
                  id="chk-playlist"
                  checked={detectPlaylist}
                  disabled={platformInfo?.platform && !platformInfo.supportsPlaylist}
                  onChange={(e) => setDetectPlaylist(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-blue-500 disabled:opacity-40"
                />
                <div className={platformInfo?.platform && !platformInfo.supportsPlaylist ? "opacity-40" : ""}>
                  <label htmlFor="chk-playlist" className="text-xs font-semibold text-gray-300 cursor-pointer flex items-center gap-1">
                    <CheckSquare className="w-3.5 h-3.5 text-emerald-400" /> Detect Playlists
                  </label>
                  <p className="text-[10px] text-gray-500">Auto-flattens YouTube and SoundCloud playlists into download sequences.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Engine Status Info */}
          <div className="bg-gradient-to-br from-indigo-900/40 to-blue-900/10 border border-indigo-500/20 rounded-2xl p-6 shadow-md relative overflow-hidden backdrop-blur-md">
            <h4 className="text-sm font-semibold text-indigo-300 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> yt-dlp Core
            </h4>
            <p className="text-xs text-gray-300 leading-relaxed">
              Midea runs cloud-virtualized <code className="font-mono text-blue-300 bg-blue-950/40 px-1 py-0.5 rounded">yt-dlp</code> binaries linked with highly-optimized <code className="font-mono text-emerald-300 bg-emerald-950/40 px-1 py-0.5 rounded">FFmpeg</code> muxing libraries. Downloader pipelines feature multi-socket connection mapping to bypass rate restrictions.
            </p>
            <div className="mt-4 flex gap-4 text-[10px] font-mono text-gray-500 uppercase font-semibold">
              <div>Version: <span className="text-gray-300 font-bold">2026.06.26</span></div>
              <div>Bridges: <span className="text-gray-300 font-bold">FFmpeg v6.1</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

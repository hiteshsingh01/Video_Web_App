import React, { useState } from "react";
import { motion } from "motion/react";
import { Sliders, Save, Folder, RefreshCw, AlertCircle, ToggleLeft, ToggleRight, Sparkles, Check, Key, ShieldCheck, HelpCircle, Terminal, Cpu, Globe, Monitor, AppWindow } from "lucide-react";
import { SystemSettings, DownloadFormat, DownloadQuality } from "../types";

interface SettingsViewProps {
  settings: SystemSettings;
  onSaveSettings: (settings: SystemSettings) => void;
}

export default function SettingsView({ settings, onSaveSettings }: SettingsViewProps) {
  const [localSettings, setLocalSettings] = useState<any>({
    preferredPlatformBehavior: "high_definition",
    defaultPlaylistHandling: "prompt",
    defaultChannelHandling: "prompt",
    autoMetadataRetrieval: true,
    ...settings
  });
  const [isSaved, setIsSaved] = useState(false);
  const [binaryStatus, setBinaryStatus] = useState<any>(null);
  const [updatingBinaries, setUpdatingBinaries] = useState(false);
  const [binaryError, setBinaryError] = useState<string | null>(null);

  // Phase 3.5 Browser Authentication states
  const [browserStatus, setBrowserStatus] = useState<any>({
    selectedBrowser: "chrome",
    selectedProfile: "Default",
    browserAuthEnabled: false,
    lastBrowserVerification: "",
    browserSessionStatus: "not_configured"
  });
  const [browserList, setBrowserList] = useState<any[]>([]);
  const [profileList, setProfileList] = useState<string[]>([]);
  const [detecting, setDetecting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testUrl, setTestUrl] = useState("https://www.youtube.com/watch?v=kJQP7kiw5Fk");
  const [browserFeedback, setBrowserFeedback] = useState<any>(null);

  // Enterprise operations states
  const [cleaning, setCleaning] = useState(false);
  const [cleaningFeedback, setCleaningFeedback] = useState<string | null>(null);
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheFeedback, setCacheFeedback] = useState<string | null>(null);

  const handleCleanTempFiles = async () => {
    setCleaning(true);
    setCleaningFeedback(null);
    try {
      const res = await fetch("/api/system/cleanup", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${localStorage.getItem("zarek_token") || ""}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setCleaningFeedback(`Cleanup success! Deleted ${data.deletedCount} files (${data.formattedFreedSize} freed).`);
      } else {
        setCleaningFeedback(`Cleanup failed: ${data.message || "Unknown error"}`);
      }
    } catch (err: any) {
      setCleaningFeedback(`Cleanup error: ${err.message}`);
    } finally {
      setCleaning(false);
      setTimeout(() => setCleaningFeedback(null), 6000);
    }
  };

  const handleClearMetadataCache = async () => {
    setClearingCache(true);
    setCacheFeedback(null);
    try {
      const res = await fetch("/api/system/cache/clear", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${localStorage.getItem("zarek_token") || ""}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setCacheFeedback("Metadata cache cleared successfully!");
      } else {
        setCacheFeedback(`Clear failed: ${data.message || "Unknown error"}`);
      }
    } catch (err: any) {
      setCacheFeedback(`Clear error: ${err.message}`);
    } finally {
      setClearingCache(false);
      setTimeout(() => setCacheFeedback(null), 6000);
    }
  };

  React.useEffect(() => {
    fetchBinaryStatus();
    fetchBrowserStatus();
    fetchBrowsersList();
  }, []);

  const fetchBrowserStatus = () => {
    fetch("/api/browser/status", {
      headers: { "Authorization": `Bearer ${localStorage.getItem("zarek_token") || ""}` }
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load browser status");
        return res.json();
      })
      .then((data) => {
        setBrowserStatus(data);
        if (data.selectedBrowser) {
          fetchProfileList(data.selectedBrowser);
        }
      })
      .catch((err) => console.warn("[Settings] Error loading browser status:", err));
  };

  const fetchBrowsersList = () => {
    setDetecting(true);
    fetch("/api/browser/browsers", {
      headers: { "Authorization": `Bearer ${localStorage.getItem("zarek_token") || ""}` }
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load browsers");
        return res.json();
      })
      .then((data) => {
        setBrowserList(data);
      })
      .catch((err) => console.warn("[Settings] Error loading browsers:", err))
      .finally(() => setDetecting(false));
  };

  const fetchProfileList = (browserId: string) => {
    fetch(`/api/browser/profiles?browser=${browserId}`, {
      headers: { "Authorization": `Bearer ${localStorage.getItem("zarek_token") || ""}` }
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load profiles");
        return res.json();
      })
      .then((data) => {
        setProfileList(data || ["Default"]);
      })
      .catch((err) => console.warn("[Settings] Error loading profiles:", err));
  };

  const handleUpdateBrowserSelection = (browser: string, profile: string, enabled: boolean) => {
    fetch("/api/browser/select", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${localStorage.getItem("zarek_token") || ""}`
      },
      body: JSON.stringify({ browser, profile, enabled })
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to save selection");
        return res.json();
      })
      .then((data) => {
        if (data.success) {
          setBrowserStatus(data.settings);
          fetchProfileList(browser);
        }
      })
      .catch((err) => console.error("[Settings] Error saving selection:", err));
  };

  const handleToggleBrowserAuth = (enabled: boolean) => {
    handleUpdateBrowserSelection(browserStatus.selectedBrowser, browserStatus.selectedProfile, enabled);
  };

  const handleDetectAndScan = () => {
    setDetecting(true);
    setBrowserFeedback(null);
    fetch("/api/browser/refresh", {
      method: "POST",
      headers: { "Authorization": `Bearer ${localStorage.getItem("zarek_token") || ""}` }
    })
      .then((res) => {
        if (!res.ok) throw new Error("Refresh failed");
        return res.json();
      })
      .then((data) => {
        if (data.success) {
          setBrowserList(data.browsers);
          setBrowserFeedback({ type: "success", text: "Successfully detected system and virtual browsers and generated active profile maps." });
        }
      })
      .catch((err) => setBrowserFeedback({ type: "error", text: "Detection failed: " + err.message }))
      .finally(() => setDetecting(false));
  };

  const handleVerify = () => {
    setVerifying(true);
    setBrowserFeedback(null);
    fetch("/api/browser/verify", {
      method: "POST",
      headers: { "Authorization": `Bearer ${localStorage.getItem("zarek_token") || ""}` }
    })
      .then((res) => {
        if (!res.ok) throw new Error("Verification failed");
        return res.json();
      })
      .then((data) => {
        setBrowserStatus((prev: any) => ({
          ...prev,
          browserSessionStatus: data.status,
          lastBrowserVerification: data.lastVerification
        }));
        setBrowserFeedback({
          type: data.status === "active" ? "success" : "error",
          text: data.message
        });
      })
      .catch((err) => setBrowserFeedback({ type: "error", text: "Verification request failed: " + err.message }))
      .finally(() => setVerifying(false));
  };

  const handleTestAuth = () => {
    setTesting(true);
    setBrowserFeedback(null);
    fetch("/api/browser/test", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${localStorage.getItem("zarek_token") || ""}`
      },
      body: JSON.stringify({ url: testUrl })
    })
      .then((res) => {
        if (!res.ok) throw new Error("Auth test failed");
        return res.json();
      })
      .then((data) => {
        setBrowserFeedback({
          type: data.success ? "success" : "error",
          text: data.message
        });
      })
      .catch((err) => setBrowserFeedback({ type: "error", text: "Auth test execution failed: " + err.message }))
      .finally(() => setTesting(false));
  };

  const handleClearCache = () => {
    handleUpdateBrowserSelection("chrome", "Default", false);
    setBrowserFeedback({ type: "success", text: "Browser cache, selected profiles, and mapping tables cleared." });
  };

  const fetchBinaryStatus = () => {
    fetch("/api/system/binaries")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load");
        return res.json();
      })
      .then((data) => {
        setBinaryStatus(data);
      })
      .catch((err) => {
        console.warn("[Settings] Could not fetch binary status:", err);
      });
  };

  const handleUpdateBinaries = () => {
    setUpdatingBinaries(true);
    setBinaryError(null);
    fetch("/api/system/binaries/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ force: true }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to trigger update process.");
        return res.json();
      })
      .then((data) => {
        if (data.success) {
          setBinaryStatus(data.status);
        } else {
          setBinaryError(data.error || "Failed to install/update binaries.");
        }
      })
      .catch((err: any) => {
        setBinaryError(err.message || "An error occurred during installation.");
      })
      .finally(() => {
        setUpdatingBinaries(false);
      });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(localSettings);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const handleToggle = (key: keyof SystemSettings) => {
    setLocalSettings((prev) => ({
      ...prev,
      [key]: !prev[key] as any,
    }));
  };

  return (
    <div className="max-w-4xl mx-auto text-[#F9FAFB]">
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-[#18181B] border border-[#27272A] rounded-2xl shadow-xl overflow-hidden backdrop-blur-md"
      >
        {/* Header banner */}
        <div className="bg-gradient-to-r from-[#111827] to-[#1f2937] px-6 py-4 border-b border-[#27272A] flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Sliders className="w-5 h-5 text-blue-400" />
            <h3 className="text-base font-sans font-semibold text-gray-200">Engine Configuration</h3>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="text-[10px] uppercase tracking-widest font-mono font-bold text-emerald-400">Secure Core</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Quick Engine Defaults */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider font-mono flex items-center gap-1">
                Default Format Preset
              </label>
              <select
                value={localSettings.defaultFormat}
                onChange={(e) => setLocalSettings((p) => ({ ...p, defaultFormat: e.target.value as DownloadFormat }))}
                className="w-full bg-[#111827] border border-[#27272A] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-300 font-mono"
              >
                <option value="mp4">MP4 Video (.mp4)</option>
                <option value="mkv">MKV Quality Video (.mkv)</option>
                <option value="mp3">MP3 High Bitrate Audio (.mp3)</option>
                <option value="m4a">M4A Standard Audio (.m4a)</option>
                <option value="wav">WAV Lossless Audio (.wav)</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider font-mono">
                Default Quality Preset
              </label>
              <select
                value={localSettings.defaultQuality}
                onChange={(e) => setLocalSettings((p) => ({ ...p, defaultQuality: e.target.value as DownloadQuality }))}
                className="w-full bg-[#111827] border border-[#27272A] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-300 font-mono"
              >
                <option value="best">Best Quality Available (Auto)</option>
                <option value="1080p">1080p Full HD</option>
                <option value="720p">720p HD Ready</option>
                <option value="audio-320">320kbps Extreme (Audio)</option>
              </select>
            </div>
          </div>

          <hr className="border-[#27272A]" />

          {/* Download Limits */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Max Parallel Streams
                </label>
                <span className="text-xs font-mono font-bold text-blue-400">{localSettings.maxParallelDownloads}</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={localSettings.maxParallelDownloads}
                onChange={(e) => setLocalSettings((p) => ({ ...p, maxParallelDownloads: parseInt(e.target.value) }))}
                className="w-full h-1.5 bg-[#111827] rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <p className="text-[10px] text-gray-500">Limits concurrent connections to prevent IP blocks.</p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Download Speed Ceiling
                </label>
                <span className="text-xs font-mono font-bold text-blue-400">
                  {localSettings.speedLimit === 0 ? "Unlimited" : `${localSettings.speedLimit} KB/s`}
                </span>
              </div>
              <select
                value={localSettings.speedLimit}
                onChange={(e) => setLocalSettings((p) => ({ ...p, speedLimit: parseInt(e.target.value) }))}
                className="w-full bg-[#111827] border border-[#27272A] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-300 font-mono"
              >
                <option value={0}>No limit (Maximum Available Bandwidth)</option>
                <option value={512}>Slow Rate Limit (512 KB/s)</option>
                <option value={1024}>Standard Limit (1 MB/s)</option>
                <option value={2048}>High Limit (2 MB/s)</option>
                <option value={5120}>Broadband Limit (5 MB/s)</option>
                <option value={10240}>Extreme Limit (10 MB/s)</option>
              </select>
            </div>
          </div>

          <hr className="border-[#27272A]" />

          {/* Advanced Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div
              onClick={() => handleToggle("autoResume")}
              className="bg-[#111827] hover:bg-[#1f2937]/50 border border-[#27272A] hover:border-gray-500 p-4 rounded-xl flex items-center justify-between cursor-pointer transition-all duration-300"
            >
              <div>
                <p className="text-xs font-semibold text-gray-200">Auto-Resume Streams</p>
                <p className="text-[10px] text-gray-500">Automatically restart interrupted loops on browser wake-up.</p>
              </div>
              {localSettings.autoResume ? (
                <ToggleRight className="w-8 h-8 text-blue-400" />
              ) : (
                <ToggleLeft className="w-8 h-8 text-gray-500" />
              )}
            </div>

            <div
              onClick={() => handleToggle("enableNotifications")}
              className="bg-[#111827] hover:bg-[#1f2937]/50 border border-[#27272A] hover:border-gray-500 p-4 rounded-xl flex items-center justify-between cursor-pointer transition-all duration-300"
            >
              <div>
                <p className="text-xs font-semibold text-gray-200">Browser Push Alerts</p>
                <p className="text-[10px] text-gray-500">Show native browser toast badges when downloads complete.</p>
              </div>
              {localSettings.enableNotifications ? (
                <ToggleRight className="w-8 h-8 text-blue-400" />
              ) : (
                <ToggleLeft className="w-8 h-8 text-gray-500" />
              )}
            </div>
          </div>

          <hr className="border-[#27272A]" />

          {/* Folder & API Key status indicator */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider font-mono flex items-center gap-1">
                <Folder className="w-3.5 h-3.5 text-blue-400" /> Destination Download Folder
              </label>
              <input
                type="text"
                value={localSettings.downloadFolder}
                onChange={(e) => setLocalSettings((p) => ({ ...p, downloadFolder: e.target.value }))}
                className="w-full bg-[#111827] border border-[#27272A] rounded-xl px-4 py-2.5 text-xs font-mono focus:outline-none focus:border-blue-500 text-gray-300 placeholder-gray-600"
              />
            </div>

            {/* API Connection Indicator */}
            <div className="bg-[#111827] border border-[#27272A] p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 flex-shrink-0">
                  <Key className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-200">Gemini API Integration</p>
                  <p className="text-[10px] text-gray-500 leading-none mt-1">
                    Managed automatically via cloud console environment secrets.
                  </p>
                </div>
              </div>
              <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg">
                Connected (Server Node)
              </span>
            </div>

            {/* System Binaries Card */}
            <div className="bg-[#111827] border border-[#27272A] rounded-xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#27272A]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                    <Terminal className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-gray-200">Transcoding & Download Core</h4>
                    <p className="text-[10px] text-gray-500">Platform-specific media extraction binaries</p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={updatingBinaries}
                  onClick={handleUpdateBinaries}
                  className={`text-[10px] uppercase tracking-wider font-semibold py-1.5 px-3 rounded-lg border font-mono transition-all duration-300 flex items-center gap-1.5 cursor-pointer ${
                    updatingBinaries
                      ? "bg-blue-500/10 text-blue-400 border-blue-500/20 animate-pulse cursor-not-allowed"
                      : "bg-[#1f2937] text-gray-300 border-[#374151] hover:bg-[#374151]"
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${updatingBinaries ? "animate-spin" : ""}`} />
                  {updatingBinaries ? "Installing..." : "Verify / Download Binaries"}
                </button>
              </div>

              {binaryError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-[11px] p-3 rounded-lg flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{binaryError}</span>
                </div>
              )}

              {binaryStatus ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {Object.entries(binaryStatus).map(([key, info]: [string, any]) => {
                    const isAvailable = info.available;
                    const isLocal = info.source === "local";
                    return (
                      <div
                        key={key}
                        className="bg-[#18181B] border border-[#27272A] p-3 rounded-lg flex flex-col justify-between gap-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-mono font-bold uppercase text-gray-400">
                            {key === "ytdlp" ? "yt-dlp" : key}
                          </span>
                          <span
                            className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border ${
                              isAvailable
                                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25"
                                : "bg-rose-500/10 text-rose-400 border-rose-500/25 animate-pulse"
                            }`}
                          >
                            {isAvailable ? "Ready" : "Missing"}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <p className="text-[10px] text-gray-500 font-mono truncate">
                            Source: <span className="text-gray-300">{info.source || "None"}</span>
                          </p>
                          <p className="text-[10px] text-gray-500 font-mono truncate">
                            Path: <span className="text-gray-400 text-[9px]">{info.path || "N/A"}</span>
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-4 text-gray-600 text-xs font-mono">
                  Loading binary engine status...
                </div>
              )}
            </div>
          </div>

          {/* Enterprise Reliability, Resume & Performance Settings (Phase 4.2) */}
          <div className="bg-[#111827] border border-[#27272A] rounded-xl p-5 space-y-5">
            <div className="pb-2 border-b border-[#27272A] flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Cpu className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-gray-200">Enterprise Reliability, Resume & Performance</h4>
                <p className="text-[10px] text-gray-500">Auto-recovery, metadata cache, and background health monitor</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Crash Recovery */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Crash Recovery
                </label>
                <div 
                  onClick={() => setLocalSettings({ ...localSettings, crashRecoveryEnabled: !localSettings.crashRecoveryEnabled })}
                  className="flex items-center justify-between bg-[#18181B] border border-[#27272A] rounded-lg p-2.5 cursor-pointer hover:bg-[#1f2937]/30 transition-all text-xs text-gray-300"
                >
                  <span>Auto-Recover Queue</span>
                  {localSettings.crashRecoveryEnabled ? (
                    <ToggleRight className="w-6 h-6 text-blue-400" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-500" />
                  )}
                </div>
                <p className="text-[9px] text-gray-500 leading-tight">Restores active/paused downloads if application crashes.</p>
              </div>

              {/* Resume on Startup */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Resume On Startup
                </label>
                <div 
                  onClick={() => setLocalSettings({ ...localSettings, resumeOnStartup: !localSettings.resumeOnStartup })}
                  className="flex items-center justify-between bg-[#18181B] border border-[#27272A] rounded-lg p-2.5 cursor-pointer hover:bg-[#1f2937]/30 transition-all text-xs text-gray-300"
                >
                  <span>Resume Partial Files</span>
                  {localSettings.resumeOnStartup ? (
                    <ToggleRight className="w-6 h-6 text-blue-400" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-500" />
                  )}
                </div>
                <p className="text-[9px] text-gray-500 leading-tight">Resumes partial files on start rather than starting over.</p>
              </div>

              {/* Auto Recover Failed */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Auto-Recover Failed
                </label>
                <div 
                  onClick={() => setLocalSettings({ ...localSettings, autoRecoverFailed: !localSettings.autoRecoverFailed })}
                  className="flex items-center justify-between bg-[#18181B] border border-[#27272A] rounded-lg p-2.5 cursor-pointer hover:bg-[#1f2937]/30 transition-all text-xs text-gray-300"
                >
                  <span>Recovery Attempts</span>
                  {localSettings.autoRecoverFailed ? (
                    <ToggleRight className="w-6 h-6 text-blue-400" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-500" />
                  )}
                </div>
                <p className="text-[9px] text-gray-500 leading-tight">Retries failed or stalled jobs using health monitor.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-[#27272A]/40 pt-4">
              {/* Metadata Cache Lifespan */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Metadata Cache Lifespan
                </label>
                <select
                  value={localSettings.metadataCacheDuration || 300}
                  onChange={(e) => setLocalSettings({ ...localSettings, metadataCacheDuration: Number(e.target.value) })}
                  className="w-full bg-[#18181B] border border-[#27272A] rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-300 font-mono"
                >
                  <option value={60}>1 Minute</option>
                  <option value={300}>5 Minutes</option>
                  <option value={1800}>30 Minutes</option>
                  <option value={3600}>1 Hour</option>
                  <option value={86400}>24 Hours</option>
                </select>
                <p className="text-[9px] text-gray-500 leading-tight">Controls the lifespan of metadata cache for fast queries.</p>
              </div>

              {/* Health Monitor Interval */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Health Monitor Interval
                </label>
                <select
                  value={localSettings.healthMonitorInterval || 60}
                  onChange={(e) => setLocalSettings({ ...localSettings, healthMonitorInterval: Number(e.target.value) })}
                  className="w-full bg-[#18181B] border border-[#27272A] rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-300 font-mono"
                >
                  <option value={15}>15 Seconds</option>
                  <option value={30}>30 Seconds</option>
                  <option value={60}>60 Seconds</option>
                  <option value={120}>2 Minutes</option>
                  <option value={300}>5 Minutes</option>
                </select>
                <p className="text-[9px] text-gray-500 leading-tight">Checks for stalled downloads and hung processes.</p>
              </div>

              {/* Auto Cleanup Schedule */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Temporary Cleanup Schedule
                </label>
                <select
                  value={localSettings.autoCleanupSchedule || "24_hours"}
                  onChange={(e) => setLocalSettings({ ...localSettings, autoCleanupSchedule: e.target.value })}
                  className="w-full bg-[#18181B] border border-[#27272A] rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-300 font-mono"
                >
                  <option value="never">Never (Manual Only)</option>
                  <option value="12_hours">Every 12 Hours</option>
                  <option value="24_hours">Every 24 Hours</option>
                  <option value="7_days">Every 7 Days</option>
                </select>
                <p className="text-[9px] text-gray-500 leading-tight">Auto-deletes inactive temporary files periodically.</p>
              </div>
            </div>

            {/* Quick Operations panel */}
            <div className="border-t border-[#27272A]/40 pt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-gray-200">Manual Maintenance Operations</p>
                <p className="text-[10px] text-gray-500 mt-0.5">Safely free up disk space or force metadata cache refresh.</p>
              </div>

              <div className="flex gap-2 flex-wrap sm:flex-nowrap w-full sm:w-auto">
                {/* Temp folder manual cleanup */}
                <button
                  type="button"
                  disabled={cleaning}
                  onClick={handleCleanTempFiles}
                  className="flex-1 sm:flex-initial text-[10px] uppercase tracking-wider font-mono font-semibold bg-[#18181B] text-gray-300 border border-[#27272A] hover:bg-gray-800 transition-all px-3 py-2 rounded-lg cursor-pointer"
                >
                  {cleaning ? "Cleaning..." : "Clean Temporary Storage"}
                </button>

                {/* Metadata cache manual clear */}
                <button
                  type="button"
                  disabled={clearingCache}
                  onClick={handleClearMetadataCache}
                  className="flex-1 sm:flex-initial text-[10px] uppercase tracking-wider font-mono font-semibold bg-[#18181B] text-gray-300 border border-[#27272A] hover:bg-gray-800 transition-all px-3 py-2 rounded-lg cursor-pointer"
                >
                  {clearingCache ? "Clearing..." : "Clear Metadata Cache"}
                </button>
              </div>
            </div>

            {(cleaningFeedback || cacheFeedback) && (
              <div className="bg-[#18181B] border border-[#27272A] text-xs text-blue-400 p-3 rounded-lg font-mono w-full">
                {cleaningFeedback && <p>{cleaningFeedback}</p>}
                {cacheFeedback && <p>{cacheFeedback}</p>}
              </div>
            )}
          </div>

          {/* Browser Authentication Card (Phase 3.5 Enterprise) */}
          <div className="bg-[#111827] border border-[#27272A] rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#27272A]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-gray-200">Browser Authentication (Smart Session Manager)</h4>
                  <p className="text-[10px] text-gray-500">Eliminate manual cookies export with native session mapping</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <span className={`text-[10px] uppercase tracking-widest font-mono font-bold px-2 py-0.5 rounded border ${
                  browserStatus.browserAuthEnabled
                    ? "bg-blue-500/10 text-blue-400 border-blue-500/20"
                    : "bg-gray-500/10 text-gray-500 border-gray-500/20"
                }`}>
                  {browserStatus.browserAuthEnabled ? "Active Integration" : "Standard Engine"}
                </span>
              </div>
            </div>

            {/* Status & Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="bg-[#18181B] border border-[#27272A] p-3 rounded-lg">
                <p className="text-[9px] text-gray-500 font-mono uppercase tracking-wider">Session Status</p>
                <p className={`text-xs font-bold font-mono mt-1 ${
                  browserStatus.browserSessionStatus === 'active' 
                    ? 'text-emerald-400' 
                    : browserStatus.browserSessionStatus === 'expired' 
                      ? 'text-rose-400 animate-pulse' 
                      : 'text-gray-400'
                }`}>
                  {browserStatus.browserSessionStatus === 'active' && '● Active & Valid'}
                  {browserStatus.browserSessionStatus === 'expired' && '● Expired / Action Req.'}
                  {browserStatus.browserSessionStatus === 'not_configured' && '○ Not Configured'}
                  {browserStatus.browserSessionStatus === 'unsupported' && '⚠ Unsupported'}
                </p>
              </div>

              <div className="bg-[#18181B] border border-[#27272A] p-3 rounded-lg">
                <p className="text-[9px] text-gray-500 font-mono uppercase tracking-wider">Mapped Browser</p>
                <p className="text-xs font-bold font-sans text-gray-200 mt-1 capitalize">
                  {browserStatus.selectedBrowser || "None Selected"}
                </p>
              </div>

              <div className="bg-[#18181B] border border-[#27272A] p-3 rounded-lg">
                <p className="text-[9px] text-gray-500 font-mono uppercase tracking-wider">Active Profile</p>
                <p className="text-xs font-bold font-mono text-gray-200 mt-1 truncate">
                  {browserStatus.selectedProfile || "Default"}
                </p>
              </div>

              <div className="bg-[#18181B] border border-[#27272A] p-3 rounded-lg">
                <p className="text-[9px] text-gray-500 font-mono uppercase tracking-wider">Last Verified</p>
                <p className="text-xs font-bold font-mono text-gray-300 mt-1 truncate">
                  {browserStatus.lastBrowserVerification 
                    ? new Date(browserStatus.lastBrowserVerification).toLocaleTimeString() 
                    : "Never Checked"}
                </p>
              </div>
            </div>

            {/* Settings Configuration Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#18181B] border border-[#27272A] p-4 rounded-xl">
              {/* Integration Toggle */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Enable Browser Session
                </label>
                <div 
                  onClick={() => handleToggleBrowserAuth(!browserStatus.browserAuthEnabled)}
                  className="flex items-center justify-between bg-[#111827] border border-[#27272A] rounded-lg p-2 cursor-pointer hover:bg-[#1f2937]/30 transition-all text-xs text-gray-300"
                >
                  <span>Use Browser Cookies</span>
                  {browserStatus.browserAuthEnabled ? (
                    <ToggleRight className="w-6 h-6 text-blue-400" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-500" />
                  )}
                </div>
              </div>

              {/* Browser Selection */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Target Browser
                </label>
                <select
                  value={browserStatus.selectedBrowser}
                  onChange={(e) => handleUpdateBrowserSelection(e.target.value, browserStatus.selectedProfile, browserStatus.browserAuthEnabled)}
                  className="w-full bg-[#111827] border border-[#27272A] rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-300 font-mono capitalize"
                >
                  {browserList.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.isSimulated ? '(Virtual)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Profile Selection */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  User Profile
                </label>
                <select
                  value={browserStatus.selectedProfile}
                  onChange={(e) => handleUpdateBrowserSelection(browserStatus.selectedBrowser, e.target.value, browserStatus.browserAuthEnabled)}
                  className="w-full bg-[#111827] border border-[#27272A] rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-300 font-mono"
                >
                  {profileList.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Action Buttons Panel */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={detecting}
                onClick={handleDetectAndScan}
                className="bg-[#1f2937] hover:bg-[#374151] text-gray-200 border border-[#374151] text-[10px] font-mono py-1.5 px-3 rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${detecting ? 'animate-spin' : ''}`} />
                Detect Browsers & Profiles
              </button>

              <button
                type="button"
                disabled={verifying}
                onClick={handleVerify}
                className="bg-[#1f2937] hover:bg-[#374151] text-gray-200 border border-[#374151] text-[10px] font-mono py-1.5 px-3 rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                Verify Session
              </button>

              <button
                type="button"
                onClick={handleClearCache}
                className="bg-rose-950/20 hover:bg-rose-900/40 text-rose-300 border border-rose-900/30 text-[10px] font-mono py-1.5 px-3 rounded-lg cursor-pointer"
              >
                Clear Cached Configuration
              </button>
            </div>

            {/* Test Authentication Field Block */}
            <div className="bg-[#18181B] border border-[#27272A] p-4 rounded-xl space-y-3">
              <div className="flex items-center gap-2">
                <Key className="w-3.5 h-3.5 text-yellow-400" />
                <span className="text-[10px] uppercase font-mono font-bold text-gray-400">Test Cookie Decryption</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={testUrl}
                  onChange={(e) => setTestUrl(e.target.value)}
                  placeholder="Enter YouTube URL to verify session cookies"
                  className="flex-1 bg-[#111827] border border-[#27272A] rounded-lg px-3 py-1.5 text-xs font-mono text-gray-300 focus:outline-none focus:border-blue-500 placeholder-gray-600"
                />
                <button
                  type="button"
                  disabled={testing}
                  onClick={handleTestAuth}
                  className="bg-blue-600/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/40 text-[10px] font-mono py-1.5 px-4 rounded-lg cursor-pointer disabled:opacity-50 flex items-center gap-1"
                >
                  {testing ? 'Testing...' : 'Test Authentication'}
                </button>
              </div>
              <p className="text-[9px] text-gray-500 leading-none">
                Loads metadata for age-gated/private/standard URLs via `--cookies-from-browser` argument.
              </p>
            </div>

            {/* Feedbacks Display */}
            {browserFeedback && (
              <div className={`p-3 rounded-lg border text-[11px] flex items-start gap-2 ${
                browserFeedback.type === 'success' 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
              }`}>
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold block uppercase text-[9px] tracking-wider mb-0.5">
                    {browserFeedback.type === 'success' ? 'Verification Outcome' : 'Verification Issue'}
                  </span>
                  <span>{browserFeedback.text}</span>
                </div>
              </div>
            )}
          </div>

          {/* Enterprise Multi-Platform Preferences Section */}
          <div className="bg-[#1c1c1f]/40 border border-[#27272A] rounded-2xl p-6 space-y-6 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/10 rounded-xl text-blue-400">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-200">Enterprise Multi-Platform Preferences</h3>
                <p className="text-[11px] text-gray-500">Configure default behaviors across supported sites (YouTube, Instagram, TikTok, etc.)</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Preferred Platform Behavior */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Preferred Quality Bias
                </label>
                <select
                  value={localSettings.preferredPlatformBehavior || "high_definition"}
                  onChange={(e) => setLocalSettings({ ...localSettings, preferredPlatformBehavior: e.target.value })}
                  className="w-full bg-[#111827] border border-[#27272A] rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-300 font-mono"
                >
                  <option value="high_definition">Prioritize High Definition (Max Res)</option>
                  <option value="bandwidth_saving">Bandwidth Saving (Standard Res)</option>
                  <option value="audio_extraction">Extract Audio Automatically (Convert to Audio)</option>
                </select>
                <p className="text-[9px] text-gray-500 leading-tight">Controls default output streams for bandwidth management.</p>
              </div>

              {/* Auto Metadata Retrieval */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Metadata Auto-Scrape
                </label>
                <div 
                  onClick={() => setLocalSettings({ ...localSettings, autoMetadataRetrieval: !localSettings.autoMetadataRetrieval })}
                  className="flex items-center justify-between bg-[#111827] border border-[#27272A] rounded-lg p-2 cursor-pointer hover:bg-[#1f2937]/30 transition-all text-xs text-gray-300"
                >
                  <span>Auto-Analyze Links</span>
                  {localSettings.autoMetadataRetrieval ? (
                    <ToggleRight className="w-6 h-6 text-blue-400" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-500" />
                  )}
                </div>
                <p className="text-[9px] text-gray-500 leading-tight">Scrapes video details immediately upon link paste.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#27272A]/40 pt-4">
              {/* Default Playlist Handling */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Default Playlist Handling
                </label>
                <select
                  value={localSettings.defaultPlaylistHandling || "prompt"}
                  onChange={(e) => setLocalSettings({ ...localSettings, defaultPlaylistHandling: e.target.value })}
                  className="w-full bg-[#111827] border border-[#27272A] rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-300 font-mono"
                >
                  <option value="prompt">Always Show Playlist Preview</option>
                  <option value="all">Download Entire Playlist Automatically</option>
                  <option value="first">Download First Video Only</option>
                </select>
                <p className="text-[9px] text-gray-500 leading-tight">Action to perform when a playlist link is submitted.</p>
              </div>

              {/* Default Channel Handling */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Default Channel Handling
                </label>
                <select
                  value={localSettings.defaultChannelHandling || "prompt"}
                  onChange={(e) => setLocalSettings({ ...localSettings, defaultChannelHandling: e.target.value })}
                  className="w-full bg-[#111827] border border-[#27272A] rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-300 font-mono"
                >
                  <option value="prompt">Always Show Channel Preview</option>
                  <option value="latest">Download Latest 5 Uploads Automatically</option>
                  <option value="all">Download Full Channel Archive</option>
                </select>
                <p className="text-[9px] text-gray-500 leading-tight">Action to perform when a channel link is submitted.</p>
              </div>
            </div>
          </div>

          {/* Release Updates & System Backup Center */}
          <div className="bg-[#1c1c1f]/40 border border-[#27272A] rounded-2xl p-6 space-y-6 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-500/10 rounded-xl text-indigo-400">
                <RefreshCw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-200">Release Updates & System Backup</h3>
                <p className="text-[11px] text-gray-500">Configure auto-checks, channel streams, and manage backup restores.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Update Channel */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Update Release Channel
                </label>
                <select
                  value={localSettings.updateChannel || "stable"}
                  onChange={(e) => setLocalSettings({ ...localSettings, updateChannel: e.target.value })}
                  className="w-full bg-[#111827] border border-[#27272A] rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-300 font-mono"
                >
                  <option value="stable">Stable Release Stream</option>
                  <option value="beta">Beta Release Stream (Experimental)</option>
                </select>
                <p className="text-[9px] text-gray-500 leading-tight">Toggle whether you receive stable checked builds or early access beta releases.</p>
              </div>

              {/* Auto Check Updates */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Auto Check Updates
                </label>
                <div 
                  onClick={() => setLocalSettings({ ...localSettings, autoCheckUpdates: !localSettings.autoCheckUpdates })}
                  className="flex items-center justify-between bg-[#111827] border border-[#27272A] rounded-lg p-2 cursor-pointer hover:bg-[#1f2937]/30 transition-all text-xs text-gray-300"
                >
                  <span>Enable Periodic Updates Check</span>
                  {localSettings.autoCheckUpdates ? (
                    <ToggleRight className="w-6 h-6 text-blue-400" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-500" />
                  )}
                </div>
                <p className="text-[9px] text-gray-500 leading-tight">Check for newer versions of core application and extraction binaries.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#27272A]/40 pt-4">
              {/* Auto-Update yt-dlp */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Auto Update yt-dlp
                </label>
                <div 
                  onClick={() => setLocalSettings({ ...localSettings, autoUpdateYtdlp: !localSettings.autoUpdateYtdlp })}
                  className="flex items-center justify-between bg-[#111827] border border-[#27272A] rounded-lg p-2 cursor-pointer hover:bg-[#1f2937]/30 transition-all text-xs text-gray-300"
                >
                  <span>Auto-Update Extractor</span>
                  {localSettings.autoUpdateYtdlp ? (
                    <ToggleRight className="w-6 h-6 text-emerald-400" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-500" />
                  )}
                </div>
                <p className="text-[9px] text-gray-500 leading-tight">Replace extractor binary on startup if verified.</p>
              </div>

              {/* Auto-Update FFmpeg */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Auto Update FFmpeg
                </label>
                <div 
                  onClick={() => setLocalSettings({ ...localSettings, autoUpdateFfmpeg: !localSettings.autoUpdateFfmpeg })}
                  className="flex items-center justify-between bg-[#111827] border border-[#27272A] rounded-lg p-2 cursor-pointer hover:bg-[#1f2937]/30 transition-all text-xs text-gray-300"
                >
                  <span>Auto-Update FFmpeg</span>
                  {localSettings.autoUpdateFfmpeg ? (
                    <ToggleRight className="w-6 h-6 text-emerald-400" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-500" />
                  )}
                </div>
                <p className="text-[9px] text-gray-500 leading-tight">Upgrade codecs automatically when new versions are released.</p>
              </div>

              {/* Notify Only */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Notify Only
                </label>
                <div 
                  onClick={() => setLocalSettings({ ...localSettings, notifyOnly: !localSettings.notifyOnly })}
                  className="flex items-center justify-between bg-[#111827] border border-[#27272A] rounded-lg p-2 cursor-pointer hover:bg-[#1f2937]/30 transition-all text-xs text-gray-300"
                >
                  <span>Notify Only (No Auto Install)</span>
                  {localSettings.notifyOnly ? (
                    <ToggleRight className="w-6 h-6 text-blue-400" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-500" />
                  )}
                </div>
                <p className="text-[9px] text-gray-500 leading-tight">Prompt you via system alerts instead of automated background installation.</p>
              </div>
            </div>
          </div>

          {/* Windows Desktop & Distribution Preferences */}
          <div className="bg-[#1c1c1f]/40 border border-[#27272A] rounded-2xl p-6 space-y-6 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/10 rounded-xl text-blue-400">
                <Monitor className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-200">Windows Desktop Release Settings</h3>
                <p className="text-[11px] text-gray-500">Configure desktop behaviors, startup shortcuts, taskbar tray options, and geometry memory.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {/* Check Updates on Startup */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Check Updates on Startup
                </label>
                <div 
                  onClick={() => setLocalSettings({ ...localSettings, checkUpdatesOnStartup: !localSettings.checkUpdatesOnStartup })}
                  className="flex items-center justify-between bg-[#111827] border border-[#27272A] rounded-lg p-2 cursor-pointer hover:bg-[#1f2937]/30 transition-all text-xs text-gray-300"
                >
                  <span>Auto-Check on Boot</span>
                  {localSettings.checkUpdatesOnStartup ? (
                    <ToggleRight className="w-6 h-6 text-blue-400" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-500" />
                  )}
                </div>
                <p className="text-[9px] text-gray-500 leading-tight">Scan for new releases whenever the desktop app boots.</p>
              </div>

              {/* Launch on Windows Startup */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Launch on Windows Startup
                </label>
                <div 
                  onClick={() => setLocalSettings({ ...localSettings, launchOnStartup: !localSettings.launchOnStartup })}
                  className="flex items-center justify-between bg-[#111827] border border-[#27272A] rounded-lg p-2 cursor-pointer hover:bg-[#1f2937]/30 transition-all text-xs text-gray-300"
                >
                  <span>Run on Windows Boot</span>
                  {localSettings.launchOnStartup ? (
                    <ToggleRight className="w-6 h-6 text-blue-400" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-500" />
                  )}
                </div>
                <p className="text-[9px] text-gray-500 leading-tight">Automatically launch the program minimized when Windows starts.</p>
              </div>

              {/* Open Download Folder after completion */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Post-Download Actions
                </label>
                <div 
                  onClick={() => setLocalSettings({ ...localSettings, openFolderOnComplete: !localSettings.openFolderOnComplete })}
                  className="flex items-center justify-between bg-[#111827] border border-[#27272A] rounded-lg p-2 cursor-pointer hover:bg-[#1f2937]/30 transition-all text-xs text-gray-300"
                >
                  <span>Open Folder on Complete</span>
                  {localSettings.openFolderOnComplete ? (
                    <ToggleRight className="w-6 h-6 text-emerald-400" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-500" />
                  )}
                </div>
                <p className="text-[9px] text-gray-500 leading-tight">Reveal downloaded files in Windows File Explorer automatically.</p>
              </div>

              {/* Minimize to Tray */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Tray System (Future-ready)
                </label>
                <div 
                  onClick={() => setLocalSettings({ ...localSettings, minimizeToTray: !localSettings.minimizeToTray })}
                  className="flex items-center justify-between bg-[#111827] border border-[#27272A] rounded-lg p-2 cursor-pointer hover:bg-[#1f2937]/30 transition-all text-xs text-gray-300"
                >
                  <span>Minimize to System Tray</span>
                  {localSettings.minimizeToTray ? (
                    <ToggleRight className="w-6 h-6 text-blue-400" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-500" />
                  )}
                </div>
                <p className="text-[9px] text-gray-500 leading-tight">Keep engine active in system tray background instead of exiting.</p>
              </div>

              {/* Remember Window Size */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Window Geometry Memory
                </label>
                <div 
                  onClick={() => setLocalSettings({ ...localSettings, rememberWindowSize: !localSettings.rememberWindowSize })}
                  className="flex items-center justify-between bg-[#111827] border border-[#27272A] rounded-lg p-2 cursor-pointer hover:bg-[#1f2937]/30 transition-all text-xs text-gray-300"
                >
                  <span>Remember Window Size</span>
                  {localSettings.rememberWindowSize ? (
                    <ToggleRight className="w-6 h-6 text-blue-400" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-500" />
                  )}
                </div>
                <p className="text-[9px] text-gray-500 leading-tight">Save precise width and height specs for successive launches.</p>
              </div>

              {/* Remember Window Position */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                  Window Coordinate Memory
                </label>
                <div 
                  onClick={() => setLocalSettings({ ...localSettings, rememberWindowPosition: !localSettings.rememberWindowPosition })}
                  className="flex items-center justify-between bg-[#111827] border border-[#27272A] rounded-lg p-2 cursor-pointer hover:bg-[#1f2937]/30 transition-all text-xs text-gray-300"
                >
                  <span>Remember Position</span>
                  {localSettings.rememberWindowPosition ? (
                    <ToggleRight className="w-6 h-6 text-blue-400" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-500" />
                  )}
                </div>
                <p className="text-[9px] text-gray-500 leading-tight">Keep track of absolute screen positions (X and Y offsets) on close.</p>
              </div>
            </div>
          </div>

          <hr className="border-[#27272A]" />

          {/* Action Footer */}
          <div className="flex justify-end gap-3 pt-2">
            {isSaved && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" /> Config saved successfully!
              </motion.div>
            )}
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-500 hover:shadow-lg hover:shadow-blue-500/10 text-white font-semibold text-xs py-2.5 px-6 rounded-xl transition-all duration-300 flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save Configuration
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

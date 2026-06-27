import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { 
  ShieldAlert, RefreshCw, Terminal, Database, Cpu, 
  Layers, HardDrive, Chrome, CheckCircle2, AlertTriangle, 
  Clock, ArrowUpCircle, Download, ShieldCheck, Play, 
  Save, History, FileUp, Sparkles, Check
} from "lucide-react";

export default function DiagnosticsView() {
  const [loading, setLoading] = useState(false);
  const [diagnostics, setDiagnostics] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Update operation states
  const [updatingApp, setUpdatingApp] = useState(false);
  const [updatingYtdlp, setUpdatingYtdlp] = useState(false);
  const [updatingFfmpeg, setUpdatingFfmpeg] = useState(false);
  const [updateFeedback, setUpdateFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Simulated control panel states
  const [simAppVer, setSimAppVer] = useState("1.1.0");
  const [simYtdlpVer, setSimYtdlpVer] = useState("2026.06.30");
  const [simFfmpegVer, setSimFfmpegVer] = useState("7.1.0");
  const [savingSim, setSavingSim] = useState(false);

  // Backup & Restore states
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const fetchDiagnostics = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("zarek_token") || "";
      const res = await fetch("/api/system/diagnostics", {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (!res.ok) {
        throw new Error(`Failed to load system diagnostics: ${res.statusText}`);
      }
      const data = await res.json();
      setDiagnostics(data);
      setLastUpdated(new Date());

      // Prepopulate simulation controls
      if (data.application) {
        setSimAppVer(data.application.latestVersion || "1.1.0");
        setSimYtdlpVer(data.binaries.ytDlp.latestVersion || "2026.06.30");
        setSimFfmpegVer(data.binaries.ffmpeg.latestVersion || "7.1.0");
      }
    } catch (err: any) {
      console.error("[Diagnostics] Fetch error:", err.message);
      setError(err.message || "An unexpected error occurred while loading diagnostics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiagnostics();
  }, []);

  // Update trigger methods
  const handleUpdateApp = async () => {
    setUpdatingApp(true);
    setUpdateFeedback(null);
    try {
      const token = localStorage.getItem("zarek_token") || "";
      const res = await fetch("/api/update/application", {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setUpdateFeedback({ type: "success", message: data.message });
        await fetchDiagnostics();
      } else {
        setUpdateFeedback({ type: "error", message: data.message || "Update transaction failed." });
      }
    } catch (err: any) {
      setUpdateFeedback({ type: "error", message: err.message });
    } finally {
      setUpdatingApp(false);
    }
  };

  const handleUpdateYtdlp = async () => {
    setUpdatingYtdlp(true);
    setUpdateFeedback(null);
    try {
      const token = localStorage.getItem("zarek_token") || "";
      const res = await fetch("/api/update/ytdlp", {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setUpdateFeedback({ type: "success", message: data.message });
        await fetchDiagnostics();
      } else {
        setUpdateFeedback({ type: "error", message: data.message || "yt-dlp binary update failed." });
      }
    } catch (err: any) {
      setUpdateFeedback({ type: "error", message: err.message });
    } finally {
      setUpdatingYtdlp(false);
    }
  };

  const handleUpdateFfmpeg = async () => {
    setUpdatingFfmpeg(true);
    setUpdateFeedback(null);
    try {
      const token = localStorage.getItem("zarek_token") || "";
      const res = await fetch("/api/update/ffmpeg", {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setUpdateFeedback({ type: "success", message: data.message });
        await fetchDiagnostics();
      } else {
        setUpdateFeedback({ type: "error", message: data.message || "FFmpeg binaries update failed." });
      }
    } catch (err: any) {
      setUpdateFeedback({ type: "error", message: err.message });
    } finally {
      setUpdatingFfmpeg(false);
    }
  };

  const handleSaveSimulatedReleases = async () => {
    setSavingSim(true);
    setUpdateFeedback(null);
    try {
      const token = localStorage.getItem("zarek_token") || "";
      const res = await fetch("/api/update/simulate", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          application: simAppVer,
          ytdlp: simYtdlpVer,
          ffmpeg: simFfmpegVer
        })
      });
      const data = await res.json();
      if (data.success) {
        setUpdateFeedback({ type: "success", message: "Simulated remote repository releases successfully updated!" });
        await fetchDiagnostics();
      } else {
        setUpdateFeedback({ type: "error", message: data.message || "Failed to update simulated versions." });
      }
    } catch (err: any) {
      setUpdateFeedback({ type: "error", message: err.message });
    } finally {
      setSavingSim(false);
    }
  };

  // Backup & Restore methods
  const handleExportBackup = async () => {
    try {
      const token = localStorage.getItem("zarek_token") || "";
      const res = await fetch("/api/settings/export", {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to export settings");
      const data = await res.json();

      // Download file to disk
      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(data, null, 2))}`;
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", jsonString);
      downloadAnchor.setAttribute("download", `midea_backup_${new Date().toISOString().split("T")[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      setBackupFeedback({ type: "success", message: "System configurations successfully exported as JSON file." });
    } catch (err: any) {
      setBackupFeedback({ type: "error", message: `Export error: ${err.message}` });
    }
  };

  const handleImportBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) return;

    setImporting(true);
    setBackupFeedback(null);

    try {
      const fileReader = new FileReader();
      fileReader.onload = async (event) => {
        try {
          const rawContent = event.target?.result as string;
          const parsedJson = JSON.parse(rawContent);

          const token = localStorage.getItem("zarek_token") || "";
          const res = await fetch("/api/settings/import", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${token}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify(parsedJson)
          });
          const data = await res.json();

          if (data.success) {
            setBackupFeedback({ type: "success", message: "Backup successfully restored! Configurations and preferences active." });
            setImportFile(null);
            // Reset files field
            const fileInput = document.getElementById("backup-file-input") as HTMLInputElement;
            if (fileInput) fileInput.value = "";
          } else {
            setBackupFeedback({ type: "error", message: data.message || "Restoration failed standard validation checks." });
          }
        } catch (err: any) {
          setBackupFeedback({ type: "error", message: `Invalid JSON format: ${err.message}` });
        } finally {
          setImporting(false);
        }
      };
      fileReader.readAsText(importFile);
    } catch (err: any) {
      setBackupFeedback({ type: "error", message: `File read error: ${err.message}` });
      setImporting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto text-[#F9FAFB] space-y-6">
      {/* Title Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#18181B] border border-[#27272A] rounded-2xl p-6 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-sans font-semibold tracking-tight text-gray-100">
              System Diagnostics & Enterprise Health
            </h2>
          </div>
          <p className="text-xs text-gray-400">
            Real-time server capability analysis, binary upgrades, backup operations, and relational persistence verification.
          </p>
        </div>

        <button
          onClick={fetchDiagnostics}
          disabled={loading}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 hover:shadow-lg hover:shadow-blue-500/10 disabled:opacity-50 text-white font-semibold text-xs py-2 px-4 rounded-xl transition-all cursor-pointer font-sans"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Diagnosing..." : "Run System Diagnostics"}
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs p-4 rounded-xl flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {diagnostics && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-6"
        >
          {/* TOP SECTION: Software Update & Release Management (Phase 4.3 Goal) */}
          <div className="bg-[#18181B] border border-[#27272A] rounded-2xl p-6 space-y-5 shadow-lg">
            <div className="pb-3 border-b border-[#27272A]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <ArrowUpCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-200">Software Update & Release Management</h3>
                  <p className="text-[11px] text-gray-500">Compare, verify, and perform safe, non-disruptive binary upgrades.</p>
                </div>
              </div>

              {diagnostics.application && (
                <div className="text-[10px] text-gray-400 font-mono flex items-center gap-1.5 bg-[#111827] px-3 py-1.5 rounded-lg border border-[#27272A]">
                  <Clock className="w-3.5 h-3.5 text-gray-500" />
                  <span>Last Update Check: {diagnostics.application.lastUpdateCheck === "Never" ? "Never Checked" : new Date(diagnostics.application.lastUpdateCheck).toLocaleTimeString()}</span>
                </div>
              )}
            </div>

            {updateFeedback && (
              <div className={`p-3.5 rounded-xl text-xs border font-mono flex items-start gap-2.5 ${
                updateFeedback.type === "success" 
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                  : "bg-rose-500/10 border-rose-500/20 text-rose-400"
              }`}>
                {updateFeedback.type === "success" ? <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" /> : <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />}
                <span>{updateFeedback.message}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Card A: Application Release */}
              {diagnostics.application && (
                <div className="bg-[#111827] border border-[#27272A] rounded-xl p-4.5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">Application Core</span>
                      {diagnostics.application.updateAvailable ? (
                        <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full">Update Available</span>
                      ) : (
                        <span className="bg-gray-800 text-gray-500 border border-gray-700 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full">Up To Date</span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1 font-mono">
                      <div>
                        <p className="text-[10px] text-gray-500 leading-none">Installed</p>
                        <p className="text-sm font-semibold text-gray-300 mt-1">v{diagnostics.application.version}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500 leading-none">Latest</p>
                        <p className="text-sm font-semibold text-blue-400 mt-1">v{diagnostics.application.latestVersion}</p>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleUpdateApp}
                    disabled={updatingApp || !diagnostics.application.updateAvailable || diagnostics.downloadsBreakdown.running > 0}
                    className="w-full text-center bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-semibold text-xs py-2 px-3 rounded-lg transition-all cursor-pointer"
                  >
                    {updatingApp ? "Upgrading Core..." : diagnostics.application.updateAvailable ? "Upgrade Core Engine" : "Current Release Active"}
                  </button>
                </div>
              )}

              {/* Card B: yt-dlp binary */}
              {diagnostics.binaries && diagnostics.binaries.ytDlp && (
                <div className="bg-[#111827] border border-[#27272A] rounded-xl p-4.5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">yt-dlp Extractor</span>
                      {diagnostics.binaries.ytDlp.updateAvailable ? (
                        <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full">Update Available</span>
                      ) : (
                        <span className="bg-gray-800 text-gray-500 border border-gray-700 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full">Up To Date</span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1 font-mono">
                      <div>
                        <p className="text-[10px] text-gray-500 leading-none">Installed</p>
                        <p className="text-xs font-semibold text-gray-300 mt-1 truncate" title={diagnostics.binaries.ytDlp.version}>{diagnostics.binaries.ytDlp.version}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500 leading-none">Latest Available</p>
                        <p className="text-xs font-semibold text-blue-400 mt-1 truncate" title={diagnostics.binaries.ytDlp.latestVersion}>{diagnostics.binaries.ytDlp.latestVersion}</p>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleUpdateYtdlp}
                    disabled={updatingYtdlp || !diagnostics.binaries.ytDlp.updateAvailable || diagnostics.downloadsBreakdown.running > 0}
                    className="w-full text-center bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-semibold text-xs py-2 px-3 rounded-lg transition-all cursor-pointer"
                  >
                    {updatingYtdlp ? "Installing & Verifying..." : diagnostics.binaries.ytDlp.updateAvailable ? "Safe Upgrade yt-dlp" : "No Binary Updates"}
                  </button>
                </div>
              )}

              {/* Card C: FFmpeg binary */}
              {diagnostics.binaries && diagnostics.binaries.ffmpeg && (
                <div className="bg-[#111827] border border-[#27272A] rounded-xl p-4.5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">FFmpeg Suite</span>
                      {diagnostics.binaries.ffmpeg.updateAvailable ? (
                        <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full">Update Available</span>
                      ) : (
                        <span className="bg-gray-800 text-gray-500 border border-gray-700 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full">Up To Date</span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1 font-mono">
                      <div>
                        <p className="text-[10px] text-gray-500 leading-none">Installed</p>
                        <p className="text-xs font-semibold text-gray-300 mt-1 truncate" title={diagnostics.binaries.ffmpeg.version}>{diagnostics.binaries.ffmpeg.version}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500 leading-none">Latest Available</p>
                        <p className="text-xs font-semibold text-blue-400 mt-1 truncate" title={diagnostics.binaries.ffmpeg.latestVersion}>{diagnostics.binaries.ffmpeg.latestVersion}</p>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleUpdateFfmpeg}
                    disabled={updatingFfmpeg || !diagnostics.binaries.ffmpeg.updateAvailable || diagnostics.downloadsBreakdown.running > 0}
                    className="w-full text-center bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-semibold text-xs py-2 px-3 rounded-lg transition-all cursor-pointer"
                  >
                    {updatingFfmpeg ? "Downloading Zip..." : diagnostics.binaries.ffmpeg.updateAvailable ? "Safe Upgrade FFmpeg" : "No Codec Updates"}
                  </button>
                </div>
              )}
            </div>

            {diagnostics.downloadsBreakdown.running > 0 && (
              <p className="text-[10px] text-amber-500 flex items-center gap-1.5 font-mono">
                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Binary updates are locked while there are running downloads in the queue ({diagnostics.downloadsBreakdown.running} active).</span>
              </p>
            )}
          </div>

          {/* LOWER SECTION: Main diagnostic stats grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card 1: Binary Engine Capabilities */}
            <div className="bg-[#18181B] border border-[#27272A] rounded-2xl p-5 space-y-4 shadow-lg">
              <div className="flex items-center gap-2.5 border-b border-[#27272A] pb-3">
                <Terminal className="w-4 h-4 text-blue-400" />
                <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider font-mono">
                  Binary Extraction Engine
                </h3>
              </div>

              <div className="space-y-3.5">
                {/* yt-dlp */}
                <div className="flex items-center justify-between bg-[#111827] border border-[#27272A] p-3 rounded-xl">
                  <div>
                    <p className="text-xs font-semibold text-gray-200">yt-dlp</p>
                    <p className="text-[10px] text-gray-500 font-mono mt-0.5">
                      Source: <span className="text-gray-300">{diagnostics.binaries.ytDlp.source}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-lg border ${
                      diagnostics.binaries.ytDlp.exists 
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                        : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                    }`}>
                      {diagnostics.binaries.ytDlp.exists ? "Online" : "Offline"}
                    </span>
                    <p className="text-[10px] text-gray-500 font-mono mt-1.5">
                      {diagnostics.binaries.ytDlp.version || "N/A"}
                    </p>
                  </div>
                </div>

                {/* FFmpeg */}
                <div className="flex items-center justify-between bg-[#111827] border border-[#27272A] p-3 rounded-xl">
                  <div>
                    <p className="text-xs font-semibold text-gray-200">FFmpeg</p>
                    <p className="text-[10px] text-gray-500 font-mono mt-0.5">
                      Source: <span className="text-gray-300">{diagnostics.binaries.ffmpeg.source}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-lg border ${
                      diagnostics.binaries.ffmpeg.exists 
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                        : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                    }`}>
                      {diagnostics.binaries.ffmpeg.exists ? "Online" : "Offline"}
                    </span>
                    <p className="text-[10px] text-gray-500 font-mono mt-1.5">
                      {diagnostics.binaries.ffmpeg.version || "N/A"}
                    </p>
                  </div>
                </div>

                {/* FFprobe */}
                <div className="flex items-center justify-between bg-[#111827] border border-[#27272A] p-3 rounded-xl">
                  <div>
                    <p className="text-xs font-semibold text-gray-200">FFprobe</p>
                    <p className="text-[10px] text-gray-500 font-mono mt-0.5">
                      Source: <span className="text-gray-300">{diagnostics.binaries.ffprobe.source}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-lg border ${
                      diagnostics.binaries.ffprobe.exists 
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                        : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                    }`}>
                      {diagnostics.binaries.ffprobe.exists ? "Online" : "Offline"}
                    </span>
                    <p className="text-[10px] text-gray-500 font-mono mt-1.5">
                      {diagnostics.binaries.ffprobe.version || "N/A"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Database & Redis Node Status */}
            <div className="bg-[#18181B] border border-[#27272A] rounded-2xl p-5 space-y-4 shadow-lg">
              <div className="flex items-center gap-2.5 border-b border-[#27272A] pb-3">
                <Database className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider font-mono">
                  Data Persistence & Message Bus
                </h3>
              </div>

              <div className="space-y-4 pt-1">
                {/* Prisma / DB */}
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center border flex-shrink-0 ${
                    diagnostics.database.isRealDatabase 
                      ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                      : "bg-amber-500/10 border-amber-500/20 text-amber-400 animate-pulse"
                  }`}>
                    <Database className="w-5 h-5" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-gray-200">PostgreSQL Instance</p>
                      <span className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.2 rounded border ${
                        diagnostics.database.isRealDatabase 
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                          : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                      }`}>
                        {diagnostics.database.isRealDatabase ? "Postgres-DB" : "In-Memory Fallback"}
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-400 leading-tight">
                      {diagnostics.database.isRealDatabase 
                        ? "Direct client pool successfully connected. Tables and relational indexes active."
                        : "Could not connect to PostgreSQL. Operating in safe in-memory collection cache fallback."}
                    </p>
                    {diagnostics.application && (
                      <p className="text-[9px] text-gray-500 font-mono mt-1">
                        DB Schema Version: <span className="text-gray-300">{diagnostics.application.databaseSchemaVersion}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Redis / Queue status */}
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center border flex-shrink-0 ${
                    diagnostics.redis.isRealRedis 
                      ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                      : "bg-amber-500/10 border-amber-500/20 text-amber-400"
                  }`}>
                    <Cpu className="w-5 h-5" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-gray-200">Redis Broker Server</p>
                      <span className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.2 rounded border ${
                        diagnostics.redis.isRealRedis 
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                          : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                      }`}>
                        {diagnostics.redis.isRealRedis ? "Redis-Live" : "In-Memory Mock"}
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-400 leading-tight">
                      {diagnostics.redis.isRealRedis 
                        ? "Redis cluster active on local/cloud run node. Reliable distributed queue locking online."
                        : "Using local in-memory MockRedis adapter. Multi-thread safety and memory persistence active."}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 3: WebSocket & Worker Threads */}
            <div className="bg-[#18181B] border border-[#27272A] rounded-2xl p-5 space-y-4 shadow-lg">
              <div className="flex items-center gap-2.5 border-b border-[#27272A] pb-3">
                <Layers className="w-4 h-4 text-purple-400" />
                <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider font-mono">
                  WebSocket & Worker Threads
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#111827] border border-[#27272A] p-4 rounded-xl text-center space-y-1">
                  <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider font-mono">
                    Active WebSockets
                  </p>
                  <p className="text-2xl font-bold text-purple-400 font-mono">
                    {diagnostics.websocket.totalConnections}
                  </p>
                  <p className="text-[9px] text-gray-400 leading-none">
                    Across {diagnostics.websocket.activeUsers} authenticated user(s).
                  </p>
                </div>

                <div className="bg-[#111827] border border-[#27272A] p-4 rounded-xl text-center space-y-1">
                  <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider font-mono">
                    Active Workers
                  </p>
                  <p className="text-2xl font-bold text-indigo-400 font-mono">
                    {diagnostics.workers.activeCount}
                  </p>
                  <p className="text-[9px] text-gray-400 leading-none">
                    Currently executing in-memory.
                  </p>
                </div>
              </div>

              {diagnostics.workers.activeJobIds.length > 0 ? (
                <div className="bg-[#111827] border border-[#27272A] p-3 rounded-xl space-y-2">
                  <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider font-mono">
                    Running Jobs PIDs/IDs
                  </p>
                  <div className="flex gap-1.5 flex-wrap">
                    {diagnostics.workers.activeJobIds.map((id: string) => (
                      <span 
                        key={id}
                        className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[9px] font-mono font-semibold px-2 py-0.5 rounded-lg"
                      >
                        {id.substring(0, 12)}...
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-[10px] text-gray-500 font-mono text-center py-2.5">
                  No background download worker threads active.
                </p>
              )}
            </div>

            {/* Card 4: Downloads Breakdown */}
            <div className="bg-[#18181B] border border-[#27272A] rounded-2xl p-5 space-y-4 shadow-lg">
              <div className="flex items-center gap-2.5 border-b border-[#27272A] pb-3">
                <Layers className="w-4 h-4 text-pink-400" />
                <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider font-mono">
                  Downloads State Breakdown
                </h3>
              </div>

              <div className="grid grid-cols-5 gap-2">
                <div className="bg-[#111827] border border-[#27272A] p-2.5 rounded-xl text-center">
                  <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider font-mono">Run</p>
                  <p className="text-base font-bold text-blue-400 font-mono mt-1">
                    {diagnostics.downloadsBreakdown.running}
                  </p>
                </div>
                <div className="bg-[#111827] border border-[#27272A] p-2.5 rounded-xl text-center">
                  <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider font-mono">Prep</p>
                  <p className="text-base font-bold text-indigo-400 font-mono mt-1">
                    {diagnostics.downloadsBreakdown.preparing}
                  </p>
                </div>
                <div className="bg-[#111827] border border-[#27272A] p-2.5 rounded-xl text-center">
                  <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider font-mono">Que</p>
                  <p className="text-base font-bold text-amber-400 font-mono mt-1">
                    {diagnostics.downloadsBreakdown.pending}
                  </p>
                </div>
                <div className="bg-[#111827] border border-[#27272A] p-2.5 rounded-xl text-center">
                  <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider font-mono">Pau</p>
                  <p className="text-base font-bold text-gray-400 font-mono mt-1">
                    {diagnostics.downloadsBreakdown.paused}
                  </p>
                </div>
                <div className="bg-[#111827] border border-[#27272A] p-2.5 rounded-xl text-center">
                  <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider font-mono">Err</p>
                  <p className="text-base font-bold text-red-400 font-mono mt-1">
                    {diagnostics.downloadsBreakdown.failed}
                  </p>
                </div>
              </div>

              <div className="bg-[#111827] border border-[#27272A] p-3 rounded-xl flex items-center justify-between text-xs font-mono text-gray-400">
                <span>Total Active Records:</span>
                <span className="text-gray-200 font-bold">{diagnostics.downloadsBreakdown.totalActive}</span>
              </div>
            </div>

            {/* Card 5: Memory & Cache Usage */}
            <div className="bg-[#18181B] border border-[#27272A] rounded-2xl p-5 space-y-4 shadow-lg">
              <div className="flex items-center gap-2.5 border-b border-[#27272A] pb-3">
                <HardDrive className="w-4 h-4 text-blue-400" />
                <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider font-mono">
                  Memory Pools & Storage Cache
                </h3>
              </div>

              <div className="space-y-3">
                {/* Metadata Cache stats */}
                <div className="flex items-center justify-between bg-[#111827] border border-[#27272A] p-3.5 rounded-xl">
                  <div>
                    <p className="text-xs font-semibold text-gray-200">Metadata Cache pool</p>
                    <p className="text-[10px] text-gray-500 leading-tight mt-0.5">
                      Avoids slow scraped calls when querying known links.
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-blue-400 font-mono">
                      {diagnostics.cache.activeItems} Active
                    </p>
                    <p className="text-[10px] text-gray-500 font-mono leading-none mt-1">
                      {diagnostics.cache.totalItems} Total / {diagnostics.cache.expiredItems} Expired
                    </p>
                  </div>
                </div>

                {/* Temporary folder stats */}
                <div className="flex items-center justify-between bg-[#111827] border border-[#27272A] p-3.5 rounded-xl">
                  <div>
                    <p className="text-xs font-semibold text-gray-200">Temporary Storage size</p>
                    <p className="text-[10px] text-gray-500 leading-tight mt-0.5">
                      Stores active downloads before multiplexer transcoding.
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-amber-400 font-mono">
                      {diagnostics.temporaryStorage.formattedSize}
                    </p>
                    <p className="text-[10px] text-gray-500 font-mono leading-none mt-1">
                      {diagnostics.temporaryStorage.fileCount} safe file(s) unlocked
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 6: Settings Backup & Restore Center (Phase 4.3 Requirement) */}
            <div className="bg-[#18181B] border border-[#27272A] rounded-2xl p-5 space-y-4 shadow-lg">
              <div className="flex items-center gap-2.5 border-b border-[#27272A] pb-3">
                <Save className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider font-mono">
                  Configuration Backup & Restore
                </h3>
              </div>

              {backupFeedback && (
                <div className={`p-2.5 rounded-xl text-[10px] font-mono border leading-tight ${
                  backupFeedback.type === "success" 
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                    : "bg-rose-500/10 border-rose-500/20 text-rose-400"
                }`}>
                  {backupFeedback.message}
                </div>
              )}

              <div className="space-y-3 pt-1">
                {/* Export Settings */}
                <div className="flex items-center justify-between bg-[#111827] border border-[#27272A] p-3 rounded-xl">
                  <div>
                    <p className="text-xs font-semibold text-gray-200">Export Backup</p>
                    <p className="text-[9px] text-gray-500 mt-0.5">Compile browser, downloader, and queue presets.</p>
                  </div>
                  <button
                    onClick={handleExportBackup}
                    className="flex items-center gap-1.5 bg-[#1f2937] hover:bg-gray-700 text-gray-200 font-semibold text-[10px] uppercase font-mono tracking-wider px-3 py-1.5 rounded-lg border border-gray-600 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export JSON
                  </button>
                </div>

                {/* Import Settings Form */}
                <form onSubmit={handleImportBackup} className="bg-[#111827] border border-[#27272A] p-3 rounded-xl space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-gray-200">Restore Configuration</p>
                    <p className="text-[9px] text-gray-500 mt-0.5">Restore settings with JSON structure compatibility check.</p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="backup-file-input"
                      type="file"
                      accept=".json"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setImportFile(e.target.files[0]);
                        }
                      }}
                      className="flex-1 bg-[#18181B] border border-[#27272A] text-gray-300 rounded-lg p-1 px-2 text-[10px] focus:outline-none focus:border-blue-500 font-mono"
                    />
                    <button
                      type="submit"
                      disabled={importing || !importFile}
                      className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-semibold text-[10px] uppercase font-mono tracking-wider px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1"
                    >
                      <FileUp className="w-3.5 h-3.5" />
                      {importing ? "Restoring..." : "Restore"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>

          {/* SIMULATED RELEASE CONTROL PANEL (For beautiful evaluation and testing!) */}
          <div className="bg-[#18181B] border border-[#27272A] rounded-2xl p-6 space-y-4 shadow-lg">
            <div className="pb-2 border-b border-[#27272A]/70 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <div>
                <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider font-mono">Simulated Repository Releases Panel</h4>
                <p className="text-[10px] text-gray-500">Modify simulated "remote" versions to instantly test update warnings, safe checks, and dry-run transactional rollback swaps.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">Simulated App Version</label>
                <input
                  type="text"
                  value={simAppVer}
                  onChange={(e) => setSimAppVer(e.target.value)}
                  className="w-full bg-[#111827] border border-[#27272A] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-200 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">Simulated yt-dlp Version</label>
                <input
                  type="text"
                  value={simYtdlpVer}
                  onChange={(e) => setSimYtdlpVer(e.target.value)}
                  className="w-full bg-[#111827] border border-[#27272A] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-200 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">Simulated FFmpeg Version</label>
                <input
                  type="text"
                  value={simFfmpegVer}
                  onChange={(e) => setSimFfmpegVer(e.target.value)}
                  className="w-full bg-[#111827] border border-[#27272A] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-200 font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={handleSaveSimulatedReleases}
                disabled={savingSim}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-2 px-4 rounded-xl transition-all cursor-pointer font-sans"
              >
                {savingSim ? "Saving Releases..." : "Update Simulated Releases"}
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Footer System Status Banner */}
      {lastUpdated && (
        <div className="text-center pb-8 flex items-center justify-center gap-1.5 text-[10px] text-gray-600 font-mono">
          <Clock className="w-3.5 h-3.5" />
          <span>Last full diagnostics pass executed at {lastUpdated.toLocaleTimeString()}</span>
        </div>
      )}
    </div>
  );
}

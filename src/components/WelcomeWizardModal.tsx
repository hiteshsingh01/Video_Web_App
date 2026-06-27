import React, { useState, useEffect } from "react";
import { 
  CheckCircle, AlertTriangle, ShieldCheck, Database, Zap, Binary, Film, Chrome, ArrowRight, Save, Play, Settings
} from "lucide-react";

interface WelcomeWizardModalProps {
  isOpen: boolean;
  onClose: (completedSettings: any) => void;
  currentSettings: any;
}

export default function WelcomeWizardModal({ isOpen, onClose, currentSettings }: WelcomeWizardModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);
  const [diagnostics, setDiagnostics] = useState<any>(null);
  
  // Local choices for first run wizard
  const [checkUpdates, setCheckUpdates] = useState(true);
  const [launchOnStartup, setLaunchOnStartup] = useState(false);
  const [openFolder, setOpenFolder] = useState(true);
  const [downloadFolder, setDownloadFolder] = useState("C:/Downloads/MideaDownloads");

  useEffect(() => {
    if (!isOpen) return;
    
    // Fetch system diagnostics on mount to populate values
    const fetchDiagnostics = async () => {
      setLoading(true);
      try {
        const rawToken = localStorage.getItem("zarek_token");
        const token = (rawToken && rawToken !== "null" && rawToken !== "undefined") ? rawToken : null;
        const response = await fetch("/api/system/diagnostics", {
          headers: {
            "Content-Type": "application/json",
            ...(token ? { "Authorization": `Bearer ${token}` } : {}),
          }
        });
        if (response.ok) {
          const data = await response.json();
          setDiagnostics(data);
        }
      } catch (err) {
        console.error("Welcome wizard failed to load diagnostics:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchDiagnostics();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleNextStep = () => {
    if (step < 3) {
      setStep((prev) => (prev + 1) as any);
    }
  };

  const handlePrevStep = () => {
    if (step > 1) {
      setStep((prev) => (prev - 1) as any);
    }
  };

  const handleFinish = () => {
    // Return preferences to parent component for storage update
    onClose({
      firstRunCompleted: true,
      checkUpdatesOnStartup: checkUpdates,
      launchOnStartup,
      openFolderOnComplete: openFolder,
      downloadFolder,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div 
        id="welcome-wizard-modal"
        className="w-full max-w-2xl bg-[#111827] border border-[#27272A] rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
      >
        {/* Step Indicator Progress Bar */}
        <div className="h-1 bg-gray-800 flex w-full">
          <div className={`h-full bg-blue-500 transition-all duration-300 ${
            step === 1 ? "w-1/3" : step === 2 ? "w-2/3" : "w-full"
          }`} />
        </div>

        {/* Wizard Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#27272A] bg-[#0c0f16]/60">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-xl text-white shadow-md shadow-blue-500/10">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-gray-100 uppercase tracking-wider font-mono">Environment Pre-flight Wizard</h1>
              <p className="text-[10px] text-gray-500 font-medium">Step {step} of 3: {
                step === 1 ? "Welcome Setup" : step === 2 ? "System Core Diagnostics" : "Windows & Core Preferences"
              }</p>
            </div>
          </div>
          <span className="text-[10px] font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/20 px-2.5 py-0.5 rounded-full">
            v1.0.0-STABLE
          </span>
        </div>

        {/* Wizard Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {step === 1 && (
            <div className="space-y-5 animate-slide-up">
              <div className="space-y-2">
                <h2 className="text-xl font-black text-white tracking-tight">Welcome to Midea Downloader Engine</h2>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Thank you for deploying the **Midea Downloader Enterprise Engine** on your workstation. 
                  This utility verifies backend database connectivity, message queues, extraction binaries, and configures Windows release startups.
                </p>
              </div>

              <div className="p-4 bg-[#18181B]/80 border border-[#27272A] rounded-xl space-y-3.5">
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-300 font-mono">Included Enterprise Subsystems</h3>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="flex gap-2.5">
                    <Database className="w-4 h-4 text-blue-400 shrink-0" />
                    <div>
                      <h4 className="font-semibold text-gray-200 leading-none">Database Architecture</h4>
                      <p className="text-[10px] text-gray-500 mt-1">PostgreSQL & Prisma data repositories.</p>
                    </div>
                  </div>
                  <div className="flex gap-2.5">
                    <Zap className="w-4 h-4 text-yellow-400 shrink-0" />
                    <div>
                      <h4 className="font-semibold text-gray-200 leading-none">Redis Sync Queues</h4>
                      <p className="text-[10px] text-gray-500 mt-1">Parallel task management with memory caching.</p>
                    </div>
                  </div>
                  <div className="flex gap-2.5">
                    <Binary className="w-4 h-4 text-purple-400 shrink-0" />
                    <div>
                      <h4 className="font-semibold text-gray-200 leading-none">Core Binaries</h4>
                      <p className="text-[10px] text-gray-500 mt-1">yt-dlp command-line media extraction wrapper.</p>
                    </div>
                  </div>
                  <div className="flex gap-2.5">
                    <Film className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <h4 className="font-semibold text-gray-200 leading-none">FFmpeg Suite</h4>
                      <p className="text-[10px] text-gray-500 mt-1">Audio stitching, file mergers, and container transcoding.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-[10px] text-gray-500 font-mono leading-relaxed border-t border-[#27272A]/40 pt-4">
                Click "Verify Environment" to run instant diagnostic checks across your operating container.
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-slide-up">
              <div className="space-y-1">
                <h2 className="text-md font-bold text-white tracking-tight">Backend & Core Verification</h2>
                <p className="text-xs text-gray-400">Verifying essential service connectors and local compilation binaries.</p>
              </div>

              {loading ? (
                <div className="h-48 flex flex-col items-center justify-center gap-3 bg-[#18181B]/30 border border-[#27272A] rounded-xl">
                  <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  <span className="text-[10px] uppercase font-mono text-gray-500 tracking-widest">Querying container subsystems...</span>
                </div>
              ) : diagnostics ? (
                <div className="space-y-3.5">
                  {/* Verification List */}
                  <div className="bg-[#09090B] border border-[#27272A] rounded-xl overflow-hidden divide-y divide-[#27272A]/50">
                    
                    {/* Database Check */}
                    <div className="flex items-start justify-between p-3.5 gap-4">
                      <div className="flex gap-3">
                        <Database className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                        <div>
                          <h4 className="text-xs font-bold text-gray-200">Database Connection</h4>
                          <p className="text-[10px] text-gray-500 mt-0.5">
                            {diagnostics.database.isRealDatabase 
                              ? "PostgreSQL database connector established securely." 
                              : "Local memory database sandbox in effect."}
                          </p>
                        </div>
                      </div>
                      {diagnostics.database.isRealDatabase ? (
                        <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                          <CheckCircle className="w-3 h-3" /> ONLINE
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-yellow-500 bg-yellow-500/10 px-2 py-0.5 rounded-full" title="Verify PostgreSQL container or configure database connection settings.">
                          <AlertTriangle className="w-3 h-3" /> SANDBOXED
                        </span>
                      )}
                    </div>

                    {/* Redis Check */}
                    <div className="flex items-start justify-between p-3.5 gap-4">
                      <div className="flex gap-3">
                        <Zap className="w-4 h-4 text-yellow-400 mt-0.5 shrink-0" />
                        <div>
                          <h4 className="text-xs font-bold text-gray-200">Redis Synced Queue</h4>
                          <p className="text-[10px] text-gray-500 mt-0.5">
                            {diagnostics.redis.isRealRedis 
                              ? "Redis backend messaging clusters active." 
                              : "High-performance in-memory fallback queue active."}
                          </p>
                        </div>
                      </div>
                      {diagnostics.redis.isRealRedis ? (
                        <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                          <CheckCircle className="w-3 h-3" /> CONNECTED
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full">
                          <CheckCircle className="w-3 h-3" /> IN-MEMORY
                        </span>
                      )}
                    </div>

                    {/* yt-dlp Check */}
                    <div className="flex items-start justify-between p-3.5 gap-4">
                      <div className="flex gap-3">
                        <Binary className="w-4 h-4 text-purple-400 mt-0.5 shrink-0" />
                        <div>
                          <h4 className="text-xs font-bold text-gray-200">yt-dlp Core Extractor</h4>
                          <p className="text-[10px] text-gray-500 mt-0.5">
                            {diagnostics.binaries.ytDlp.exists 
                              ? `Extraction binary validated successfully (v${diagnostics.binaries.ytDlp.version}).` 
                              : "Missing extractor. Download is suspended."}
                          </p>
                        </div>
                      </div>
                      {diagnostics.binaries.ytDlp.exists ? (
                        <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                          <CheckCircle className="w-3 h-3" /> VERIFIED
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-red-400 bg-red-500/10 px-2 py-0.5 rounded-full">
                          <AlertTriangle className="w-3 h-3" /> MISSING
                        </span>
                      )}
                    </div>

                    {/* FFmpeg Check */}
                    <div className="flex items-start justify-between p-3.5 gap-4">
                      <div className="flex gap-3">
                        <Film className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                        <div>
                          <h4 className="text-xs font-bold text-gray-200">FFmpeg Transcoder Suite</h4>
                          <p className="text-[10px] text-gray-500 mt-0.5">
                            {diagnostics.binaries.ffmpeg.exists 
                              ? `Codecs and stitching pipelines loaded (v${diagnostics.binaries.ffmpeg.version}).` 
                              : "Missing FFmpeg binary. High quality stitches will fail."}
                          </p>
                        </div>
                      </div>
                      {diagnostics.binaries.ffmpeg.exists ? (
                        <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                          <CheckCircle className="w-3 h-3" /> BUNDLED
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-red-400 bg-red-500/10 px-2 py-0.5 rounded-full">
                          <AlertTriangle className="w-3 h-3" /> MISSING
                        </span>
                      )}
                    </div>

                    {/* Browser Check */}
                    <div className="flex items-start justify-between p-3.5 gap-4">
                      <div className="flex gap-3">
                        <Chrome className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
                        <div>
                          <h4 className="text-xs font-bold text-gray-200">Browser Authentication Session</h4>
                          <p className="text-[10px] text-gray-500 mt-0.5">
                            Cookie extractor status: {diagnostics.browserIntegration.sessionStatus || "ready"}.
                          </p>
                        </div>
                      </div>
                      <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full">
                        ACTIVE
                      </span>
                    </div>

                  </div>

                  {/* System Guidance Blocks */}
                  {(!diagnostics.binaries.ytDlp.exists || !diagnostics.binaries.ffmpeg.exists) && (
                    <div className="p-3 bg-red-500/5 border border-red-500/20 rounded-xl space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-red-400">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Core Binaries Missing!</span>
                      </div>
                      <p className="text-[10px] text-gray-400 leading-normal">
                        To resolve missing yt-dlp or FFmpeg pipelines, log into the dashboard, go to settings or diagnostics, and click "Download & Verify Binaries". The application will automatically retrieve the correct architectures for your OS container.
                      </p>
                    </div>
                  )}

                  {!diagnostics.database.isRealDatabase && (
                    <div className="p-3 bg-yellow-500/5 border border-yellow-500/15 rounded-xl space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-yellow-500">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Running on SQLite Fallback Memory</span>
                      </div>
                      <p className="text-[10px] text-gray-400 leading-normal">
                        No external PostgreSQL database was found. The application has self-healed by provisioning a transient local SQLite storage engine. All downloader queues are operational but will purge on system restarts. Connect a PG database for enterprise persistency.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-48 flex items-center justify-center text-xs text-red-400 font-mono border border-dashed border-[#27272A] rounded-xl">
                  Failed to fetch real-time pre-flight diagnostics.
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-slide-up">
              <div className="space-y-1">
                <h2 className="text-md font-bold text-white tracking-tight">Desktop Startup & Preferences</h2>
                <p className="text-xs text-gray-400">Configure startup options and default downloading locations for desktop releases.</p>
              </div>

              <div className="space-y-4">
                {/* Download Folder Input */}
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono flex items-center gap-1">
                    <Settings className="w-3 h-3 text-blue-400" /> Default Windows Downloads Folder
                  </label>
                  <input
                    type="text"
                    value={downloadFolder}
                    onChange={(e) => setDownloadFolder(e.target.value)}
                    className="w-full bg-[#09090B] border border-[#27272A] rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-blue-500 text-gray-200 font-mono"
                    placeholder="C:/Downloads/MideaDownloads"
                  />
                  <p className="text-[9px] text-gray-500 leading-normal">Specify the absolute directory path where final videos and audio files are exported.</p>
                </div>

                <hr className="border-[#27272A]/40" />

                {/* Preference Toggle Rows */}
                <div className="grid grid-cols-1 gap-3.5">
                  {/* Check Updates on Startup */}
                  <div className="flex items-center justify-between bg-[#18181B]/50 border border-[#27272A]/60 p-3.5 rounded-xl">
                    <div className="space-y-0.5 pr-4">
                      <h4 className="text-xs font-bold text-gray-200">Auto-Check Updates on Boot</h4>
                      <p className="text-[10px] text-gray-500 leading-tight">Verify application and yt-dlp release versions when launching Midea Downloader.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={checkUpdates} 
                        onChange={() => setCheckUpdates(!checkUpdates)} 
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-gray-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-gray-400 after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600 peer-checked:after:bg-white" />
                    </label>
                  </div>

                  {/* Launch with Windows */}
                  <div className="flex items-center justify-between bg-[#18181B]/50 border border-[#27272A]/60 p-3.5 rounded-xl">
                    <div className="space-y-0.5 pr-4">
                      <h4 className="text-xs font-bold text-gray-200">Start with Windows Startup (Registry)</h4>
                      <p className="text-[10px] text-gray-500 leading-tight">Optionally run Midea Downloader minimized in the background on system boot.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={launchOnStartup} 
                        onChange={() => setLaunchOnStartup(!launchOnStartup)} 
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-gray-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-gray-400 after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600 peer-checked:after:bg-white" />
                    </label>
                  </div>

                  {/* Open Download Folder After completion */}
                  <div className="flex items-center justify-between bg-[#18181B]/50 border border-[#27272A]/60 p-3.5 rounded-xl">
                    <div className="space-y-0.5 pr-4">
                      <h4 className="text-xs font-bold text-gray-200">Open Folder After Download Complete</h4>
                      <p className="text-[10px] text-gray-500 leading-tight">Reveal target directories in Windows Explorer as soon as stitch merges succeed.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={openFolder} 
                        onChange={() => setOpenFolder(!openFolder)} 
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-gray-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-gray-400 after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600 peer-checked:after:bg-white" />
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Wizard Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[#27272A] bg-[#0c0f16]">
          {/* Left spacer or Prev button */}
          <div>
            {step > 1 ? (
              <button
                onClick={handlePrevStep}
                className="px-4 py-2 border border-[#27272A] hover:bg-[#1f2937] text-gray-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Previous Step
              </button>
            ) : (
              <span className="text-[10px] text-gray-500 font-mono">Enterprise Pre-flight</span>
            )}
          </div>

          {/* Right Action buttons */}
          <div>
            {step < 3 ? (
              <button
                onClick={handleNextStep}
                className="flex items-center gap-1.5 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-blue-500/15 cursor-pointer"
              >
                <span>{step === 1 ? "Verify Environment" : "Next: Preferences"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={handleFinish}
                className="flex items-center gap-1.5 px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-500/10 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 animate-pulse" />
                <span>Complete Setup & Launch</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { X, Info, Shield, Globe, Award, Calendar, GitCommit, FileText } from "lucide-react";

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface AboutInfo {
  name: string;
  version: string;
  buildDate: string;
  gitCommit: string;
  environment: string;
  platform: string;
  ytdlpVersion: string;
  ffmpegVersion: string;
  license: string;
  copyright: string;
  website: string;
  changelog: string;
}

export default function AboutModal({ isOpen, onClose }: AboutModalProps) {
  const [info, setInfo] = useState<AboutInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"info" | "changelog">("info");

  useEffect(() => {
    if (!isOpen) return;

    const fetchAboutInfo = async () => {
      setLoading(true);
      try {
        const rawToken = localStorage.getItem("zarek_token");
        const token = (rawToken && rawToken !== "null" && rawToken !== "undefined") ? rawToken : null;
        const response = await fetch("/api/system/about", {
          headers: {
            "Content-Type": "application/json",
            ...(token ? { "Authorization": `Bearer ${token}` } : {}),
          }
        });
        if (response.ok) {
          const data = await response.json();
          setInfo(data);
        }
      } catch (err) {
        console.error("Failed to load about details:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAboutInfo();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div 
        id="about-modal"
        className="w-full max-w-xl bg-[#111827] border border-[#27272A] rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#27272A]">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-blue-500/10 rounded-lg text-blue-400">
              <Info className="w-4 h-4" />
            </div>
            <span className="text-sm font-bold text-gray-200">About Midea Downloader</span>
          </div>
          <button 
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-200 rounded-lg hover:bg-gray-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Brand Presentation */}
          <div className="flex flex-col items-center text-center space-y-2 border-b border-[#27272A]/40 pb-5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white tracking-tight">Midea Downloader Engine</h2>
              <p className="text-xs text-blue-400 font-mono font-bold tracking-wider uppercase mt-0.5">Enterprise Edition</p>
            </div>
          </div>

          {/* Navigation tabs */}
          <div className="flex border-b border-[#27272A]/50 p-0.5 bg-[#18181B] rounded-lg">
            <button
              onClick={() => setActiveTab("info")}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                activeTab === "info" ? "bg-blue-600 text-white shadow-sm" : "text-gray-400 hover:text-gray-200"
              }`}
            >
              System Information
            </button>
            <button
              onClick={() => setActiveTab("changelog")}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                activeTab === "changelog" ? "bg-blue-600 text-white shadow-sm" : "text-gray-400 hover:text-gray-200"
              }`}
            >
              Release Changelog
            </button>
          </div>

          {loading ? (
            <div className="h-48 flex items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-[10px] uppercase font-mono text-gray-500 tracking-wider">Gathering Build Spec...</p>
              </div>
            </div>
          ) : info ? (
            activeTab === "info" ? (
              <div className="space-y-4">
                {/* Build Stats Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#18181B]/60 border border-[#27272A]/50 rounded-xl p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-gray-400">
                      <Award className="w-3.5 h-3.5 text-blue-400" />
                      <span className="text-[10px] font-bold uppercase tracking-wider font-mono">App Version</span>
                    </div>
                    <p className="text-xs font-bold text-gray-200 font-mono">v{info.version}</p>
                  </div>

                  <div className="bg-[#18181B]/60 border border-[#27272A]/50 rounded-xl p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-gray-400">
                      <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-[10px] font-bold uppercase tracking-wider font-mono">Build Date</span>
                    </div>
                    <p className="text-xs font-bold text-gray-200 font-mono" title={info.buildDate}>
                      {new Date(info.buildDate).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="bg-[#18181B]/60 border border-[#27272A]/50 rounded-xl p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-gray-400">
                      <GitCommit className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="text-[10px] font-bold uppercase tracking-wider font-mono">Git Commit</span>
                    </div>
                    <p className="text-xs font-bold text-gray-200 font-mono">{info.gitCommit}</p>
                  </div>

                  <div className="bg-[#18181B]/60 border border-[#27272A]/50 rounded-xl p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-gray-400">
                      <Globe className="w-3.5 h-3.5 text-purple-400" />
                      <span className="text-[10px] font-bold uppercase tracking-wider font-mono">OS Platform</span>
                    </div>
                    <p className="text-xs font-bold text-gray-200 font-mono capitalize">{info.platform}</p>
                  </div>
                </div>

                {/* Core Extractor Binaries */}
                <div className="space-y-2 border-t border-[#27272A]/40 pt-4">
                  <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 font-mono">Bundled Extraction Codecs</h4>
                  <div className="bg-[#09090B] border border-[#27272A] rounded-xl px-4 py-3 divide-y divide-[#27272A]/40">
                    <div className="flex items-center justify-between py-1.5 text-xs">
                      <span className="text-gray-400 font-medium">yt-dlp core extractor</span>
                      <span className="text-gray-200 font-bold font-mono">{info.ytdlpVersion || "Ready"}</span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 text-xs">
                      <span className="text-gray-400 font-medium">FFmpeg transcoding suite</span>
                      <span className="text-gray-200 font-bold font-mono">{info.ffmpegVersion || "Ready"}</span>
                    </div>
                  </div>
                </div>

                {/* Legal Block */}
                <div className="space-y-1 border-t border-[#27272A]/40 pt-4">
                  <div className="flex items-center gap-1.5 text-xs text-gray-400">
                    <FileText className="w-3.5 h-3.5 text-yellow-500" />
                    <span>Licensing & Copyright</span>
                  </div>
                  <div className="bg-[#18181B]/40 border border-[#27272A]/40 rounded-xl p-3 text-[10px] leading-relaxed text-gray-500 font-medium">
                    <p className="text-gray-400 font-semibold">{info.license}</p>
                    <p className="mt-1">{info.copyright}</p>
                    <p className="mt-1 flex items-center gap-1">
                      <span>Official Channel:</span>
                      <a href={info.website} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                        {info.website}
                      </a>
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="bg-[#09090B] border border-[#27272A] rounded-xl p-4 max-h-72 overflow-y-auto">
                  <pre className="text-[10px] font-mono leading-relaxed text-gray-400 whitespace-pre-wrap">
                    {info.changelog}
                  </pre>
                </div>
                <p className="text-[9px] text-gray-500 leading-tight font-mono">Changelog automatically generated on boot-up based on standard release commit histories.</p>
              </div>
            )
          ) : (
            <div className="h-48 flex items-center justify-center text-xs text-red-400 font-mono">
              Failed to retrieve build metadata specs.
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-[#27272A] bg-[#0c0f16]">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-blue-500/10 cursor-pointer"
          >
            Acknowledge
          </button>
        </div>
      </div>
    </div>
  );
}

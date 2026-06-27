import React, { useState } from "react";
import { motion } from "motion/react";
import { Sparkles, Send, Copy, Check, Info, FileText, Image, Search, ChevronRight, Play, AlertCircle, RefreshCw, BarChart2, BookOpen } from "lucide-react";
import { AIAnalysis } from "../types";

export default function AIStudioView() {
  const [url, setUrl] = useState("");
  const [context, setContext] = useState("");
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<"seo" | "metadata" | "script" | "thumbnail">("seo");
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = (text: string, fieldId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldId);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    try {
      const response = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), customTopic: context.trim() }),
      });
      const data = await response.json();
      setAnalysis(data);
    } catch (error) {
      console.error("Analysis error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 text-[#F9FAFB]">
      {/* Title Hero */}
      <div className="space-y-2">
        <h3 className="text-xl font-sans font-bold flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" /> Gemini Meta-Studio
        </h3>
        <p className="text-xs text-gray-400 max-w-2xl">
          Convert any media link into complete production-ready SEO packages, title iterations, descriptions, transcripts, timestamps, and thumbnail designs instantly using Gemini.
        </p>
      </div>

      {/* Input Form */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-[#18181B] border border-[#27272A] p-6 rounded-2xl shadow-xl relative overflow-hidden backdrop-blur-md"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full filter blur-2xl -mr-10 -mt-10" />

        <form onSubmit={handleAnalyze} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                Target URL (YouTube, Vimeo, SoundCloud, custom)
              </label>
              <input
                type="url"
                placeholder="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full bg-[#111827] border border-[#27272A] rounded-xl px-4 py-2.5 text-xs font-mono focus:outline-none focus:border-indigo-500 text-gray-300 placeholder-gray-600"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider font-mono">
                Custom Focus Topic / Brand context (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Focus on web development best practices, SEO keywords"
                value={context}
                onChange={(e) => setContext(e.target.value)}
                className="w-full bg-[#111827] border border-[#27272A] rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-indigo-500 text-gray-300 placeholder-gray-600"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-semibold text-xs py-2.5 px-4 rounded-xl shadow-lg shadow-indigo-500/20 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Generating Metadata Assets via Gemini...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Initialize AI Analysis</span>
              </>
            )}
          </button>
        </form>
      </motion.div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-4">
          <div className="bg-[#18181B] border border-[#27272A] h-12 rounded-xl animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-[#18181B] border border-[#27272A] h-96 rounded-2xl animate-pulse" />
            <div className="bg-[#18181B] border border-[#27272A] h-96 rounded-2xl animate-pulse" />
          </div>
        </div>
      )}

      {/* Results Display */}
      {analysis && !loading && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="grid grid-cols-1 lg:grid-cols-4 gap-8"
        >
          {/* Main asset tabs menu & details */}
          <div className="lg:col-span-3 space-y-6">
            <div className="bg-[#18181B] border border-[#27272A] rounded-2xl overflow-hidden shadow-xl">
              {/* Tabs Navigation */}
              <div className="flex border-b border-[#27272A] bg-[#111827]">
                <button
                  onClick={() => setActiveSubTab("seo")}
                  className={`flex-1 py-3 text-xs font-semibold border-b-2 transition-all duration-300 flex items-center justify-center gap-2 ${
                    activeSubTab === "seo"
                      ? "border-indigo-500 text-white bg-[#18181B]/50"
                      : "border-transparent text-gray-500 hover:text-gray-300"
                  }`}
                >
                  <BarChart2 className="w-4 h-4" /> SEO & Titles
                </button>
                <button
                  onClick={() => setActiveSubTab("metadata")}
                  className={`flex-1 py-3 text-xs font-semibold border-b-2 transition-all duration-300 flex items-center justify-center gap-2 ${
                    activeSubTab === "metadata"
                      ? "border-indigo-500 text-white bg-[#18181B]/50"
                      : "border-transparent text-gray-500 hover:text-gray-300"
                  }`}
                >
                  <FileText className="w-4 h-4" /> Copyable Meta Info
                </button>
                <button
                  onClick={() => setActiveSubTab("script")}
                  className={`flex-1 py-3 text-xs font-semibold border-b-2 transition-all duration-300 flex items-center justify-center gap-2 ${
                    activeSubTab === "script"
                      ? "border-indigo-500 text-white bg-[#18181B]/50"
                      : "border-transparent text-gray-500 hover:text-gray-300"
                  }`}
                >
                  <BookOpen className="w-4 h-4" /> Chapters & Transcript
                </button>
                <button
                  onClick={() => setActiveSubTab("thumbnail")}
                  className={`flex-1 py-3 text-xs font-semibold border-b-2 transition-all duration-300 flex items-center justify-center gap-2 ${
                    activeSubTab === "thumbnail"
                      ? "border-indigo-500 text-white bg-[#18181B]/50"
                      : "border-transparent text-gray-500 hover:text-gray-300"
                  }`}
                >
                  <Image className="w-4 h-4" /> Thumbnail Studio
                </button>
              </div>

              {/* Subtab Contents */}
              <div className="p-6">
                {/* SEO Subtab */}
                {activeSubTab === "seo" && (
                  <div className="space-y-6">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#111827] border border-[#27272A] p-4 rounded-xl">
                      <div>
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest font-mono">Optimized Title Suggestion</h4>
                        <p className="text-sm font-semibold text-white mt-1 select-all">{analysis.title}</p>
                      </div>
                      <button
                        onClick={() => handleCopy(analysis.title, "title")}
                        className="bg-[#18181B] hover:bg-[#27272A] border border-[#27272A] text-gray-400 hover:text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all self-end sm:self-auto cursor-pointer"
                      >
                        {copiedField === "title" ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" /> <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest font-mono">Retention Hook (First 5 Seconds)</h4>
                      <div className="bg-indigo-950/20 border border-indigo-500/20 text-indigo-200 p-4 rounded-xl text-xs leading-relaxed italic">
                        "{analysis.hook}"
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest font-mono">Focus Keywords</h4>
                        <div className="flex flex-wrap gap-2">
                          {analysis.keywords.map((k, i) => (
                            <span key={i} className="bg-[#111827] border border-[#27272A] text-xs px-2.5 py-1 rounded-lg text-gray-300 font-mono">
                              {k}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest font-mono">SEO Optimization Summary</h4>
                        <p className="text-xs text-gray-400 leading-relaxed">
                          Title is highly optimized with high-strength keywords, click-through hook alignment, and low duplicate metadata records.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Metadata Subtab */}
                {activeSubTab === "metadata" && (
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest font-mono">Full Description Template</h4>
                        <button
                          onClick={() => handleCopy(analysis.description, "desc")}
                          className="bg-[#111827] hover:bg-[#1f2937] border border-[#27272A] text-gray-400 hover:text-white px-2.5 py-1 rounded-lg text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          {copiedField === "desc" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedField === "desc" ? "Copied" : "Copy Description"}</span>
                        </button>
                      </div>
                      <textarea
                        readOnly
                        value={analysis.description}
                        rows={8}
                        className="w-full bg-[#111827] border border-[#27272A] rounded-xl p-4 text-xs font-mono text-gray-400 focus:outline-none focus:border-indigo-500 leading-relaxed"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest font-mono">Search Tags</h4>
                        <div className="flex flex-wrap gap-1.5">
                          {analysis.tags.map((tag, i) => (
                            <span key={i} className="bg-blue-500/5 text-blue-400 border border-blue-500/10 px-2 py-0.5 rounded text-[11px] font-mono">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest font-mono">Hashtags</h4>
                        <div className="flex flex-wrap gap-1.5">
                          {analysis.hashtags.map((h, i) => (
                            <span key={i} className="bg-indigo-500/5 text-indigo-400 border border-indigo-500/10 px-2 py-0.5 rounded text-[11px] font-mono">
                              {h}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Script & Chapters Subtab */}
                {activeSubTab === "script" && (
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest font-mono">Executive Summary</h4>
                      <p className="text-xs text-gray-300 leading-relaxed bg-[#111827] p-4 rounded-xl border border-[#27272A]">
                        {analysis.summary}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest font-mono">Generated Timestamps (Chapters)</h4>
                        <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                          {analysis.chapters.map((ch, i) => (
                            <div key={i} className="flex items-center gap-3 bg-[#111827] border border-[#27272A] p-2.5 rounded-lg text-xs hover:border-indigo-500/50 transition-all duration-300">
                              <span className="font-mono font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                                {ch.time}
                              </span>
                              <span className="text-gray-300 font-semibold">{ch.title}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest font-mono">Transcript Highlight Narrative</h4>
                        <div className="bg-[#111827] border border-[#27272A] p-3 rounded-xl max-h-60 overflow-y-auto text-xs font-mono text-gray-400 leading-relaxed space-y-2">
                          {analysis.transcript.split("\n").map((line, i) => (
                            <p key={i}>{line}</p>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Thumbnail Subtab */}
                {activeSubTab === "thumbnail" && (
                  <div className="space-y-6">
                    <div className="bg-[#111827] border border-[#27272A] p-4 rounded-xl space-y-2">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest font-mono">Thumbnail Text Overlay</h4>
                      <div className="text-xl font-black tracking-tight text-white select-all uppercase">
                        "{analysis.thumbnailText}"
                      </div>
                      <p className="text-[10px] text-gray-500">Overlay this short, high-contrast title onto your graphic to maximize CTR.</p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest font-mono">Gemini Imagen Generation Prompt</h4>
                        <button
                          onClick={() => handleCopy(analysis.thumbnailPrompt, "thumb")}
                          className="bg-[#111827] hover:bg-[#1f2937] border border-[#27272A] text-gray-400 hover:text-white px-2.5 py-1 rounded-lg text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          {copiedField === "thumb" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedField === "thumb" ? "Copied" : "Copy Prompt"}</span>
                        </button>
                      </div>
                      <p className="text-xs text-gray-300 leading-relaxed bg-[#111827] p-4 rounded-xl border border-[#27272A] italic">
                        "{analysis.thumbnailPrompt}"
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: SEO Gauge ScoreCard */}
          <div className="space-y-6">
            <div className="bg-[#18181B] border border-[#27272A] rounded-2xl p-6 shadow-xl text-center relative overflow-hidden backdrop-blur-md">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest font-mono mb-4">Gemini SEO Score</h4>
              
              {/* Radial Gauge SVG */}
              <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-95" viewBox="0 0 100 100">
                  <circle
                    className="text-[#111827]"
                    strokeWidth="8"
                    stroke="currentColor"
                    fill="transparent"
                    r="38"
                    cx="50"
                    cy="50"
                  />
                  <motion.circle
                    className="text-indigo-500"
                    strokeWidth="8"
                    strokeDasharray={238}
                    initial={{ strokeDashoffset: 238 }}
                    animate={{ strokeDashoffset: 238 - (238 * analysis.seoScore) / 100 }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                    r="38"
                    cx="50"
                    cy="50"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-black font-sans tracking-tight text-white">{analysis.seoScore}</span>
                  <span className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">A+ Rating</span>
                </div>
              </div>

              <p className="text-xs text-gray-400 leading-relaxed mt-4">
                This content rates exceptionally high. Gemini optimized title patterns and descriptive triggers align perfectly with top platform recommendation matrixes.
              </p>
            </div>

            {/* Quick SEO Advice Box */}
            <div className="bg-indigo-950/20 border border-indigo-500/20 text-indigo-300 p-5 rounded-2xl text-xs space-y-2 leading-relaxed">
              <h5 className="font-bold flex items-center gap-1.5"><Info className="w-4 h-4" /> Optimizing CTR</h5>
              <p>For best recommendations, ensure you paste the optimized thumbnail overlay text directly onto a visual card featuring strong color-complementary borders.</p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

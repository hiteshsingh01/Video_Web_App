import React from "react";
import { motion } from "motion/react";
import { BarChart3, Database, Globe, Layers, Activity, TrendingUp, CheckCircle, Clock } from "lucide-react";
import { AnalyticsStats } from "../types";

interface AnalyticsViewProps {
  stats: AnalyticsStats | null;
}

export default function AnalyticsView({ stats }: AnalyticsViewProps) {
  if (!stats) {
    return (
      <div className="flex items-center justify-center h-96 text-gray-500 text-xs">
        <Activity className="w-6 h-6 animate-spin mr-2" />
        Compiling storage clusters and analytical logs...
      </div>
    );
  }

  const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  const getPercentageWidth = (pct: number) => {
    return `${Math.max(5, Math.min(100, pct))}%`;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 text-[#F9FAFB]">
      {/* Bento Grid Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total completed */}
        <div className="bg-[#18181B] border border-[#27272A] p-5 rounded-2xl flex items-center gap-4 shadow-md">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] text-gray-500 uppercase font-bold font-mono tracking-widest">Completed</p>
            <h4 className="text-xl font-bold font-sans text-gray-100">{stats.completedCount} files</h4>
          </div>
        </div>

        {/* Bandwidth saved */}
        <div className="bg-[#18181B] border border-[#27272A] p-5 rounded-2xl flex items-center gap-4 shadow-md">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] text-gray-500 uppercase font-bold font-mono tracking-widest">Volume Processed</p>
            <h4 className="text-xl font-bold font-sans text-gray-100">{formatBytes(stats.totalBytes)}</h4>
          </div>
        </div>

        {/* Active queue */}
        <div className="bg-[#18181B] border border-[#27272A] p-5 rounded-2xl flex items-center gap-4 shadow-md">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Clock className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <p className="text-[10px] text-gray-500 uppercase font-bold font-mono tracking-widest">Active Queue</p>
            <h4 className="text-xl font-bold font-sans text-gray-100">{stats.activeCount} active</h4>
          </div>
        </div>

        {/* Avg Speeds */}
        <div className="bg-[#18181B] border border-[#27272A] p-5 rounded-2xl flex items-center gap-4 shadow-md">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] text-gray-500 uppercase font-bold font-mono tracking-widest">Active speed</p>
            <h4 className="text-xl font-bold font-sans text-gray-100">
              {stats.activeCount > 0 ? formatBytes(stats.speedAvg) + "/s" : "Idle"}
            </h4>
          </div>
        </div>
      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Weekly Activity (Bar chart SVG) */}
        <div className="lg:col-span-2 bg-[#18181B] border border-[#27272A] p-6 rounded-2xl shadow-xl space-y-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <TrendingUp className="w-5 h-5 text-blue-400" />
              <h4 className="text-sm font-sans font-semibold text-gray-200">Weekly Traffic Volume</h4>
            </div>
            <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded font-mono font-bold uppercase">
              Simulated Node
            </span>
          </div>

          {/* Elegant SVG-based bar chart */}
          <div className="h-60 flex items-end justify-between gap-4 pt-4 border-b border-[#27272A] pb-2 px-4">
            {stats.weeklyActivity.map((day, idx) => {
              // Map counts to height percentage (max count 10 for mapping)
              const heightPct = Math.max(15, Math.min(100, (day.count / 10) * 100));
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                  <div className="relative w-full flex justify-center">
                    {/* Tooltip */}
                    <div className="absolute bottom-full mb-2 bg-blue-600 border border-blue-400 text-[10px] px-2 py-1 rounded-lg text-white font-mono opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-md z-10 whitespace-nowrap leading-none">
                      {day.count} files ({day.sizeGb} GB)
                    </div>
                    {/* Bar */}
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${heightPct}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                      className="w-8 sm:w-12 bg-gradient-to-t from-blue-600 via-blue-500 to-indigo-500 hover:from-blue-500 hover:to-indigo-400 rounded-t-lg shadow-lg shadow-blue-500/10 cursor-pointer"
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-gray-500 uppercase font-mono tracking-wider">{day.day}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Source/Platform and Format distribution */}
        <div className="space-y-6">
          {/* Source Platforms Distribution */}
          <div className="bg-[#18181B] border border-[#27272A] p-6 rounded-2xl shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <Globe className="w-5 h-5 text-indigo-400" />
              <h4 className="text-sm font-sans font-semibold text-gray-200">Platform Distribution</h4>
            </div>

            {stats.siteDistribution.length === 0 ? (
              <p className="text-xs text-gray-500">No downloads on file</p>
            ) : (
              <div className="space-y-3.5">
                {stats.siteDistribution.map((item, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-gray-300 font-semibold uppercase">{item.name}</span>
                      <span className="text-gray-500">{item.count} items ({item.percentage}%)</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#111827] rounded-full overflow-hidden border border-[#27272A]">
                      <motion.div
                        className="h-full bg-indigo-500 rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: getPercentageWidth(item.percentage) }}
                        transition={{ duration: 0.8 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Formats distribution */}
          <div className="bg-[#18181B] border border-[#27272A] p-6 rounded-2xl shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <Layers className="w-5 h-5 text-emerald-400" />
              <h4 className="text-sm font-sans font-semibold text-gray-200">Codec & Format Distribution</h4>
            </div>

            {stats.formatDistribution.length === 0 ? (
              <p className="text-xs text-gray-500">No media items cataloged</p>
            ) : (
              <div className="space-y-3.5">
                {stats.formatDistribution.map((item, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-gray-300 font-semibold uppercase">{item.name}</span>
                      <span className="text-gray-500">{item.count} items ({item.percentage}%)</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#111827] rounded-full overflow-hidden border border-[#27272A]">
                      <motion.div
                        className="h-full bg-emerald-500 rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: getPercentageWidth(item.percentage) }}
                        transition={{ duration: 0.8 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

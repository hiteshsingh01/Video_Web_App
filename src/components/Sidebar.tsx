import React from "react";
import { Download, ListOrdered, History, Sparkles, BarChart3, Settings, ShieldAlert, LogOut, Info } from "lucide-react";

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  activeCount: number;
  user: { name?: string; email: string; role: string; avatarUrl?: string } | null;
  onLogout: () => void;
  onShowAbout: () => void;
}

export default function Sidebar({ currentTab, setCurrentTab, activeCount, user, onLogout, onShowAbout }: SidebarProps) {
  const menuItems = [
    { id: "downloader", label: "Downloader", icon: Download },
    { id: "queue", label: "Queue", icon: ListOrdered, badge: activeCount > 0 ? activeCount : undefined },
    { id: "history", label: "History", icon: History },
    { id: "ai-studio", label: "AI Studio", icon: Sparkles, accent: true },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "settings", label: "Settings", icon: Settings },
    { id: "diagnostics", label: "Diagnostics", icon: ShieldAlert },
  ];


  return (
    <div id="midea-sidebar" className="w-64 bg-[#111827] border-r border-[#1f2937] flex flex-col h-full text-[#F9FAFB]">
      {/* Brand Logo */}
      <div className="p-6 border-b border-[#1f2937] flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
          <Download className="w-5 h-5 text-white animate-pulse" />
        </div>
        <div>
          <h1 className="font-sans font-bold text-lg tracking-tight bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
            MIDEA
          </h1>
          <p className="text-[10px] text-blue-400 uppercase font-semibold tracking-widest font-mono">
            Downloader Engine
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              id={`nav-${item.id}`}
              onClick={() => setCurrentTab(item.id)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-300 text-sm font-medium ${
                isActive
                  ? item.accent
                    ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-600/10"
                    : "bg-blue-600 text-white shadow-lg shadow-blue-600/10"
                  : "text-gray-400 hover:bg-[#18181B] hover:text-[#F9FAFB]"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-5 h-5 ${isActive ? "text-white" : item.accent ? "text-indigo-400" : "text-gray-400"}`} />
                <span>{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span className="bg-blue-500/20 text-blue-400 text-xs px-2 py-0.5 rounded-full font-bold font-mono">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* User Profile & Logout */}
      {user && (
        <div className="p-4 border-t border-[#1f2937] bg-[#0c0f16]">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center font-bold text-sm text-white">
              {user.name ? user.name.substring(0, 2).toUpperCase() : user.email.substring(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-gray-200 truncate">{user.name || "User"}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold font-mono uppercase ${
                  user.role === "ADMIN" ? "bg-red-500/20 text-red-400 border border-red-500/10" : "bg-blue-500/20 text-blue-400 border border-blue-500/10"
                }`}>
                  {user.role}
                </span>
                <span className="text-[9px] text-gray-500 truncate max-w-[80px]" title={user.email}>
                  {user.email}
                </span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onShowAbout}
              className="flex items-center justify-center gap-1.5 px-3 py-2 bg-[#18181B] hover:bg-[#1f2937] border border-[#27272A] rounded-lg text-[11px] font-medium text-gray-400 transition-all duration-200 cursor-pointer"
            >
              <Info className="w-3.5 h-3.5" />
              <span>About</span>
            </button>
            <button
              onClick={onLogout}
              className="flex items-center justify-center gap-1.5 px-3 py-2 bg-[#18181B] hover:bg-red-950/40 hover:text-red-400 hover:border-red-500/20 border border-[#27272A] rounded-lg text-[11px] font-medium text-gray-400 transition-all duration-200 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}

      {/* Connection Info */}
      <div className="p-4 border-t border-[#1f2937] bg-[#09090B]/50">
        <div className="flex items-center gap-3 bg-[#18181B] p-2.5 rounded-xl border border-[#27272A]">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-ping" />
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold text-gray-200 truncate">Enterprise Node Active</p>
            <p className="text-[9px] text-gray-500 truncate font-mono">v2.0.0-postgres</p>
          </div>
        </div>
      </div>
    </div>
  );
}

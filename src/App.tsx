import React, { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import DownloaderView from "./components/DownloaderView";
import QueueView from "./components/QueueView";
import HistoryView from "./components/HistoryView";
import AIStudioView from "./components/AIStudioView";
import AnalyticsView from "./components/AnalyticsView";
import SettingsView from "./components/SettingsView";
import DiagnosticsView from "./components/DiagnosticsView";
import AuthPanel from "./components/AuthPanel";
import AboutModal from "./components/AboutModal";
import WelcomeWizardModal from "./components/WelcomeWizardModal";
import { DownloadItem, AnalyticsStats, SystemSettings, DownloadFormat, DownloadQuality } from "./types";

export default function App() {
  const [user, setUser] = useState<{ id: string; email: string; role: string; name?: string } | null>(null);
  const [currentTab, setCurrentTab] = useState<string>("downloader");
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsStats | null>(null);
  const [settings, setSettings] = useState<SystemSettings>({
    defaultFormat: "mp4",
    defaultQuality: "1080p",
    autoResume: true,
    maxParallelDownloads: 3,
    speedLimit: 0,
    downloadFolder: "C:/Downloads/MideaDownloads",
    enableNotifications: true,
    webhookUrl: "",
  });
  const [authChecking, setAuthChecking] = useState(true);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isWelcomeOpen, setIsWelcomeOpen] = useState(false);

  // Authenticated API request helper
  const apiFetch = async (url: string, options: RequestInit = {}) => {
    const rawToken = localStorage.getItem("zarek_token");
    const token = (rawToken && rawToken !== "null" && rawToken !== "undefined") ? rawToken : null;
    const headers = {
      ...options.headers,
      "Content-Type": "application/json",
      ...(token ? { "Authorization": `Bearer ${token}` } : {}),
    };
    const response = await fetch(url, { ...options, headers });
    if (response.status === 401) {
      // Invalidate local session if token is expired or unauthorized
      localStorage.removeItem("zarek_token");
      setUser(null);
    }
    return response;
  };

  // Verify authentication on mount
  const checkAuth = async () => {
    const rawToken = localStorage.getItem("zarek_token");
    const token = (rawToken && rawToken !== "null" && rawToken !== "undefined") ? rawToken : null;
    if (!token) {
      setAuthChecking(false);
      return;
    }
    try {
      const response = await apiFetch("/api/auth/me");
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      }
    } catch (error) {
      console.error("Auth check failed:", error);
    } finally {
      setAuthChecking(false);
    }
  };

  // Fetch downloads list
  const fetchDownloads = async () => {
    try {
      const response = await apiFetch("/api/downloads");
      if (response.ok) {
        const data = await response.json();
        setDownloads(data);
      }
    } catch (error) {
      console.error("Error fetching downloads:", error);
    }
  };

  // Fetch system analytics
  const fetchAnalytics = async () => {
    try {
      const response = await apiFetch("/api/analytics");
      if (response.ok) {
        const data = await response.json();
        setAnalytics(data);
      }
    } catch (error) {
      console.error("Error fetching analytics:", error);
    }
  };

  // Fetch settings config
  const fetchSettings = async () => {
    try {
      const response = await apiFetch("/api/settings");
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
        if (data.firstRunCompleted === false) {
          setIsWelcomeOpen(true);
        }
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
    }
  };

  // Sync profile data and start real-time updates when logged in
  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (!user) return;

    fetchDownloads();
    fetchAnalytics();
    fetchSettings();

    // Poll for dynamic active metrics smoothly
    const interval = setInterval(() => {
      fetchDownloads();
      fetchAnalytics();
    }, 1500);

    return () => clearInterval(interval);
  }, [user]);

  // Action: Add new download
  const handleAddDownload = async (url: string, format: DownloadFormat, quality: DownloadQuality) => {
    try {
      const response = await apiFetch("/api/downloads", {
        method: "POST",
        body: JSON.stringify({ url, format, quality }),
      });
      if (response.ok) {
        fetchDownloads();
        fetchAnalytics();
      }
    } catch (error) {
      console.error("Error adding download:", error);
    }
  };

  // Action: Pause
  const handlePause = async (id: string) => {
    try {
      const response = await apiFetch(`/api/downloads/${id}/pause`, { method: "POST" });
      if (response.ok) {
        fetchDownloads();
      }
    } catch (error) {
      console.error("Error pausing:", error);
    }
  };

  // Action: Resume
  const handleResume = async (id: string) => {
    try {
      const response = await apiFetch(`/api/downloads/${id}/resume`, { method: "POST" });
      if (response.ok) {
        fetchDownloads();
      }
    } catch (error) {
      console.error("Error resuming:", error);
    }
  };

  // Action: Cancel
  const handleCancel = async (id: string) => {
    try {
      const response = await apiFetch(`/api/downloads/${id}/cancel`, { method: "POST" });
      if (response.ok) {
        fetchDownloads();
        fetchAnalytics();
      }
    } catch (error) {
      console.error("Error cancelling:", error);
    }
  };

  // Action: Delete
  const handleDelete = async (id: string) => {
    try {
      const response = await apiFetch(`/api/downloads/${id}`, { method: "DELETE" });
      if (response.ok) {
        fetchDownloads();
        fetchAnalytics();
      }
    } catch (error) {
      console.error("Error deleting:", error);
    }
  };

  // Action: Clear Completed
  const handleClearCompleted = async () => {
    try {
      const response = await apiFetch("/api/downloads/clear-completed", { method: "POST" });
      if (response.ok) {
        fetchDownloads();
        fetchAnalytics();
      }
    } catch (error) {
      console.error("Error clearing completed downloads:", error);
    }
  };

  // Action: Save Settings
  const handleSaveSettings = async (newSettings: SystemSettings) => {
    try {
      const response = await apiFetch("/api/settings", {
        method: "POST",
        body: JSON.stringify(newSettings),
      });
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
      }
    } catch (error) {
      console.error("Error saving settings:", error);
    }
  };

  // Action: Logout
  const handleLogout = async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch (err) {
      console.error("Logout request failed:", err);
    } finally {
      localStorage.removeItem("zarek_token");
      setUser(null);
    }
  };

  const activeQueueCount = downloads.filter((d) => d.status !== "completed").length;

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#09090B] flex items-center justify-center font-sans antialiased">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-gray-500 uppercase tracking-widest font-mono">Syncing Secure Environment...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPanel onLoginSuccess={(u) => setUser(u)} />;
  }

  return (
    <div id="midea-app" className="flex h-screen bg-[#09090B] overflow-hidden text-[#F9FAFB] font-sans antialiased">
      {/* Sidebar navigation */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        activeCount={activeQueueCount}
        user={user}
        onLogout={handleLogout}
        onShowAbout={() => setIsAboutOpen(true)}
      />

      {/* Main Panel */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Header metrics */}
        <Header downloads={downloads} currentTab={currentTab} />

        {/* Dynamic Inner Tab View */}
        <main className="flex-1 overflow-y-auto p-8 bg-[#09090B]">
          {currentTab === "downloader" && (
            <DownloaderView
              onAddDownload={handleAddDownload}
              onNavigateToQueue={() => setCurrentTab("queue")}
            />
          )}

          {currentTab === "queue" && (
            <QueueView
              downloads={downloads}
              onPause={handlePause}
              onResume={handleResume}
              onCancel={handleCancel}
              onDelete={handleDelete}
              onNavigateToDownloader={() => setCurrentTab("downloader")}
            />
          )}

          {currentTab === "history" && (
            <HistoryView
              downloads={downloads}
              onDelete={handleDelete}
              onClearCompleted={handleClearCompleted}
              onNavigateToDownloader={() => setCurrentTab("downloader")}
            />
          )}

          {currentTab === "ai-studio" && <AIStudioView />}

          {currentTab === "analytics" && <AnalyticsView stats={analytics} />}

          {currentTab === "settings" && (
            <SettingsView settings={settings} onSaveSettings={handleSaveSettings} />
          )}

          {currentTab === "diagnostics" && <DiagnosticsView />}
        </main>
      </div>

      {/* Modals & Wizards */}
      <AboutModal isOpen={isAboutOpen} onClose={() => setIsAboutOpen(false)} />
      
      <WelcomeWizardModal 
        isOpen={isWelcomeOpen} 
        currentSettings={settings} 
        onClose={(completedSettings) => {
          handleSaveSettings(completedSettings);
          setIsWelcomeOpen(false);
        }} 
      />
    </div>
  );
}

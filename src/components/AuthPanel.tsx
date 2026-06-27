import React, { useState } from "react";
import { Download, ShieldCheck, Mail, Lock, User as UserIcon, ArrowRight, Sparkles } from "lucide-react";

interface AuthPanelProps {
  onLoginSuccess: (user: any, token: string) => void;
}

export default function AuthPanel({ onLoginSuccess }: AuthPanelProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [enableDevSeed, setEnableDevSeed] = useState(false);

  React.useEffect(() => {
    fetch("/api/auth/config")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP error ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        if (data && typeof data.enableDevSeed === "boolean") {
          setEnableDevSeed(data.enableDevSeed);
        }
      })
      .catch((err) => {
        console.warn("[AuthPanel] Failed to load auth config:", err);
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
    const body = isRegister ? { email, password, name } : { email, password };

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Authentication failed.");
      }

      // Store JWT token locally
      localStorage.setItem("zarek_token", data.token);
      onLoginSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleAdminBypass = async () => {
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "admin@midea.local", password: "MideaAdmin2026!" }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Bypass failed.");
      }

      localStorage.setItem("zarek_token", data.token);
      onLoginSuccess(data.user, data.token);
    } catch (err: any) {
      setError("Admin account auto-seed is still running. Please wait a moment and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="auth-container" className="min-h-screen bg-[#09090B] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative ambient gradients */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-blue-600/10 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-indigo-500/10 blur-[100px] pointer-events-none" />

      <div id="auth-card" className="w-full max-w-md bg-[#18181B]/80 backdrop-blur-xl border border-[#27272A] rounded-2xl p-8 shadow-2xl relative z-10">
        
        {/* Brand Banner */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center mx-auto shadow-lg shadow-blue-500/20 mb-4">
            <Download className="w-6 h-6 text-white" />
          </div>
          <h2 className="font-sans font-extrabold text-2xl tracking-tight bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
            MIDEA DOWNLOADER
          </h2>
          <p className="text-xs text-gray-500 uppercase font-mono tracking-widest mt-1">
            Enterprise System Gateway
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Full Name
              </label>
              <div className="relative">
                <UserIcon className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  placeholder="e.g. John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-[#09090B] border border-[#27272A] rounded-xl text-sm focus:outline-none focus:border-blue-500 transition-colors placeholder-gray-600 text-white"
                  required
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-[#09090B] border border-[#27272A] rounded-xl text-sm focus:outline-none focus:border-blue-500 transition-colors placeholder-gray-600 text-white"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Security Password
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-3.5 w-4 h-4 text-gray-500" />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-[#09090B] border border-[#27272A] rounded-xl text-sm focus:outline-none focus:border-blue-500 transition-colors placeholder-gray-600 text-white"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 mt-6 cursor-pointer"
          >
            {loading ? "Authenticating..." : isRegister ? "Create Account" : "Access System"}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        {/* Dynamic register/login toggle */}
        <div className="text-center mt-6">
          <button
            onClick={() => {
              setError(null);
              setIsRegister(!isRegister);
            }}
            className="text-xs text-blue-400 hover:text-blue-300 font-medium transition-colors"
          >
            {isRegister ? "Already have an account? Sign In" : "Need a secure profile? Create Account"}
          </button>
        </div>

        {enableDevSeed && (
          <>
            {/* Admin Bypass Splitter */}
            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-[#27272A]"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-[#18181B] px-3 text-gray-500 font-mono">Demo Entry</span>
              </div>
            </div>

            {/* Quick Admin Access Button */}
            <button
              onClick={handleAdminBypass}
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-indigo-950/40 to-blue-950/40 hover:from-indigo-900/60 hover:to-blue-900/60 border border-indigo-500/20 hover:border-indigo-500/40 text-indigo-200 rounded-xl text-xs font-semibold font-mono tracking-wide transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-indigo-400" />
              QUICK ACCESS ADMINISTRATOR
              <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-bounce" />
            </button>
          </>
        )}

      </div>
    </div>
  );
}

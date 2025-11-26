"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { nanoid } from "nanoid";
import { supabase } from "@/lib/supabase";
import { TEMPLATES, Template } from "@/types";

export default function Home() {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [template, setTemplate] = useState<Template>("went-well-didnt");
  const [displayName, setDisplayName] = useState("");
  const [isQuickMode, setIsQuickMode] = useState(false);

  const createRoom = async () => {
    if (!roomName.trim() || !displayName.trim()) return;

    setIsCreating(true);
    const roomId = nanoid(10);
    const oderId = nanoid(8);

    // Store oderId in localStorage
    localStorage.setItem("oderId", oderId);
    localStorage.setItem("displayName", displayName);

    const { error } = await supabase.from("rooms").insert({
      id: roomId,
      name: roomName,
      template: isQuickMode ? "quick" : template,
      phase: "writing",
      moderator_id: oderId,
      is_quick_mode: isQuickMode,
      timer_seconds: isQuickMode ? 300 : null,
      timer_started_at: isQuickMode ? new Date().toISOString() : null,
    });

    if (error) {
      console.error("Error creating room:", error);
      setIsCreating(false);
      return;
    }

    // Add creator as participant
    await supabase.from("participants").insert({
      room_id: roomId,
      user_id: oderId,
      display_name: displayName,
      is_moderator: true,
    });

    router.push(`/room/${roomId}`);
  };

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white flex flex-col items-center justify-center p-8 relative overflow-hidden">
      {/* Background grid */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />

      {/* Gradient orbs */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-purple-500/20 rounded-full blur-[128px]" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-emerald-500/20 rounded-full blur-[128px]" />

      <div className="relative z-10 text-center max-w-2xl">
        {/* Logo */}
        <div className="mb-8 inline-flex items-center gap-3 px-4 py-2 rounded-full border border-white/10 bg-white/5">
          <span className="text-2xl">🎯</span>
          <span className="font-mono text-sm tracking-wider text-white/60">
            RETRO SPHERE
          </span>
        </div>

        <h1 className="text-5xl md:text-7xl font-bold mb-6 tracking-tight">
          Sprint retros that
          <span className="block mt-2 bg-gradient-to-r from-purple-400 via-pink-400 to-emerald-400 bg-clip-text text-transparent">
            {"don't suck"}
          </span>
        </h1>

        <p className="text-lg text-white/50 mb-12 max-w-md mx-auto leading-relaxed">
          Real-time collaboration. Random envelope events. Actually fun
          retrospectives your team will look forward to.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={() => setShowModal(true)}
            className="group px-8 py-4 bg-white text-black font-semibold rounded-2xl hover:bg-white/90 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_40px_rgba(255,255,255,0.2)]"
          >
            Create Retro Room
            <span className="inline-block ml-2 group-hover:translate-x-1 transition-transform">
              →
            </span>
          </button>

          <button
            onClick={() => {
              const code = prompt("Enter room code:");
              if (code) router.push(`/room/${code}`);
            }}
            className="px-8 py-4 border border-white/20 text-white font-semibold rounded-2xl hover:bg-white/5 transition-all duration-300"
          >
            Join Room
          </button>
        </div>

        {/* Features */}
        <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          {[
            {
              icon: "✨",
              title: "Random Envelopes",
              desc: "Surprise events that shake up your retro",
            },
            {
              icon: "⚡",
              title: "Real-time Sync",
              desc: "Everyone sees changes instantly",
            },
            {
              icon: "🎭",
              title: "Anonymous Mode",
              desc: "Honest feedback without awkwardness",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="p-6 rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] transition-colors"
            >
              <span className="text-3xl mb-4 block">{f.icon}</span>
              <h3 className="font-semibold mb-2">{f.title}</h3>
              <p className="text-sm text-white/40">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-white/10 rounded-3xl p-8 w-full max-w-md relative">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 text-white/40 hover:text-white text-2xl"
            >
              ×
            </button>

            <h2 className="text-2xl font-bold mb-6">Create Retro Room</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-white/60 mb-2">
                  Your Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-white/30 transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm text-white/60 mb-2">
                  Room Name
                </label>
                <input
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="Sprint 23 Retro"
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-white/30 transition-colors"
                />
              </div>

              {/* Quick Mode Toggle */}
              <div
                onClick={() => setIsQuickMode(!isQuickMode)}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  isQuickMode
                    ? "bg-gradient-to-r from-amber-500/20 to-orange-500/20 border-amber-500/30"
                    : "bg-white/5 border-white/10 hover:bg-white/10"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">⚡</span>
                    <div>
                      <p className="font-medium">Quick Retro</p>
                      <p className="text-xs text-white/40">
                        5 minutes · 3 columns · Auto-timer
                      </p>
                    </div>
                  </div>
                  <div
                    className={`w-12 h-6 rounded-full p-1 transition-colors ${
                      isQuickMode ? "bg-amber-500" : "bg-white/10"
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        isQuickMode ? "translate-x-6" : "translate-x-0"
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Template Select - only show if not quick mode */}
              {!isQuickMode && (
                <div>
                  <label className="block text-sm text-white/60 mb-2">
                    Template
                  </label>
                  <select
                    value={template}
                    onChange={(e) => setTemplate(e.target.value as Template)}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-white/30 transition-colors appearance-none cursor-pointer"
                  >
                    {Object.entries(TEMPLATES)
                      .filter(([key]) => key !== "quick")
                      .map(([key, val]) => (
                        <option key={key} value={key} className="bg-[#141414]">
                          {val.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <button
                onClick={createRoom}
                disabled={isCreating || !roomName.trim() || !displayName.trim()}
                className="w-full mt-4 px-8 py-4 bg-gradient-to-r from-purple-500 to-emerald-500 text-white font-semibold rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCreating ? "Creating..." : "Create Room →"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

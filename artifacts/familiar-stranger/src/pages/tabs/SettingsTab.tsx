import React, { useState, useEffect } from "react";
import { MessageCircle, User, Shield, Activity, RefreshCw, Check, Pencil } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { GlassCard } from "@/components/ui/GlassCard";
import { NeonButton } from "@/components/ui/NeonButton";
import { useGetConversations, useCreateSession } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

const AVATAR_COLORS = [
  { label: "Cyan", value: "#00d4ff", shadow: "rgba(0,212,255,0.6)" },
  { label: "Orange", value: "#ff6b35", shadow: "rgba(255,107,53,0.6)" },
  { label: "Purple", value: "#a855f7", shadow: "rgba(168,85,247,0.6)" },
  { label: "Green", value: "#22d3ee", shadow: "rgba(34,211,238,0.6)" },
  { label: "Pink", value: "#f472b6", shadow: "rgba(244,114,182,0.6)" },
  { label: "Yellow", value: "#fbbf24", shadow: "rgba(251,191,36,0.6)" },
];

const AVATAR_COLOR_KEY = "familiar_stranger_avatar_color";
const NICKNAME_KEY = "familiar_stranger_nickname";

export default function SettingsTab() {
  const { session, login, logout } = useAuth();
  const [avatarColor, setAvatarColor] = useState(() => localStorage.getItem(AVATAR_COLOR_KEY) || "#00d4ff");
  const [avatarShadow, setAvatarShadow] = useState("rgba(0,212,255,0.6)");
  const [nickname, setNickname] = useState(() => localStorage.getItem(NICKNAME_KEY) || "");
  const [editingNickname, setEditingNickname] = useState(false);
  const [nicknameInput, setNicknameInput] = useState("");

  const createSessionMutation = useCreateSession();

  const { data: conversations } = useGetConversations(
    { strangerId: session?.strangerId || "" },
    { query: { enabled: !!session?.strangerId } }
  );

  const totalConversations = conversations?.length || 0;
  const totalMessages = conversations?.reduce((acc, curr) => acc + curr.messageCount, 0) || 0;

  useEffect(() => {
    const found = AVATAR_COLORS.find((c) => c.value === avatarColor);
    if (found) setAvatarShadow(found.shadow);
  }, [avatarColor]);

  const handleSelectColor = (color: typeof AVATAR_COLORS[0]) => {
    setAvatarColor(color.value);
    setAvatarShadow(color.shadow);
    localStorage.setItem(AVATAR_COLOR_KEY, color.value);
  };

  const handleStartEditNickname = () => {
    setNicknameInput(nickname || session?.strangerName || "");
    setEditingNickname(true);
  };

  const handleSaveNickname = () => {
    const trimmed = nicknameInput.trim();
    if (trimmed.length >= 2) {
      setNickname(trimmed);
      localStorage.setItem(NICKNAME_KEY, trimmed);
    }
    setEditingNickname(false);
  };

  const displayName = nickname || session?.strangerName || "";

  const handleResetIdentity = () => {
    if (window.confirm("Reset your identity? You'll get a new stranger name. Your memory logs will remain accessible.")) {
      createSessionMutation.mutate(
        { data: {} },
        {
          onSuccess: (data) => {
            login({ strangerId: data.strangerId, strangerName: data.strangerName });
            localStorage.removeItem(NICKNAME_KEY);
            setNickname("");
          },
        }
      );
    }
  };

  return (
    <div className="flex-1 flex flex-col p-4 w-full max-w-md mx-auto overflow-y-auto pb-28">

      {/* Avatar + Name */}
      <div className="flex flex-col items-center mt-6 mb-8">
        <div className="relative mb-4">
          <div
            className="w-24 h-24 rounded-full flex items-center justify-center border-2 transition-all duration-300"
            style={{
              borderColor: avatarColor,
              boxShadow: `0 0 24px ${avatarShadow}, 0 0 60px ${avatarShadow}33`,
              background: `radial-gradient(circle at 30% 30%, ${avatarColor}22, transparent 70%)`,
            }}
          >
            <User className="w-10 h-10" style={{ color: avatarColor }} />
          </div>
          <div
            className="absolute bottom-0 right-0 w-7 h-7 rounded-full flex items-center justify-center border border-white/20 bg-card/80 backdrop-blur-md cursor-pointer"
            onClick={() => {}}
          >
            <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
          </div>
        </div>

        {editingNickname ? (
          <div className="flex items-center gap-2 mt-1">
            <input
              type="text"
              value={nicknameInput}
              onChange={(e) => setNicknameInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSaveNickname()}
              maxLength={24}
              autoFocus
              className="bg-card/50 border border-white/20 rounded-lg px-3 py-1.5 text-sm text-foreground focus:outline-none focus:border-primary/60 w-44 text-center font-mono"
              placeholder="Your nickname..."
            />
            <button
              onClick={handleSaveNickname}
              className="w-8 h-8 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center"
            >
              <Check className="w-4 h-4 text-primary" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 mt-1 cursor-pointer group" onClick={handleStartEditNickname}>
            <h2 className="text-xl font-bold text-foreground font-mono group-hover:text-primary transition-colors">
              {displayName}
            </h2>
            <Pencil className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
          </div>
        )}

        <div className="flex items-center text-xs text-primary mt-2 px-3 py-1 bg-primary/10 rounded-full border border-primary/20">
          <Shield className="w-3 h-3 mr-1" />
          Anonymous Session Active
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <GlassCard className="p-4 flex flex-col items-center justify-center text-center border-white/10">
          <Activity className="w-5 h-5 mb-2 opacity-80" style={{ color: "#ff6b35" }} />
          <span className="text-2xl font-bold text-foreground">{totalConversations}</span>
          <span className="text-xs text-muted-foreground uppercase tracking-wider mt-0.5">Connections</span>
        </GlassCard>
        <GlassCard className="p-4 flex flex-col items-center justify-center text-center border-white/10">
          <MessageCircle className="w-5 h-5 mb-2 opacity-80" style={{ color: "#00d4ff" }} />
          <span className="text-2xl font-bold text-foreground">{totalMessages}</span>
          <span className="text-xs text-muted-foreground uppercase tracking-wider mt-0.5">Exchanges</span>
        </GlassCard>
      </div>

      {/* Avatar Color Customization */}
      <GlassCard className="p-4 mb-4 border-white/10">
        <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-full inline-block"
            style={{ backgroundColor: avatarColor, boxShadow: `0 0 6px ${avatarShadow}` }}
          />
          Avatar Color
        </h3>
        <div className="flex gap-3 flex-wrap">
          {AVATAR_COLORS.map((color) => (
            <button
              key={color.value}
              onClick={() => handleSelectColor(color)}
              title={color.label}
              className={cn(
                "w-9 h-9 rounded-full border-2 transition-all duration-200 hover:scale-110 focus:outline-none",
                avatarColor === color.value ? "scale-110" : "border-white/10 hover:border-white/30"
              )}
              style={{
                backgroundColor: color.value,
                borderColor: avatarColor === color.value ? color.value : undefined,
                boxShadow: avatarColor === color.value ? `0 0 12px ${color.shadow}` : undefined,
              }}
            >
              {avatarColor === color.value && (
                <Check className="w-4 h-4 text-black mx-auto" />
              )}
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Nickname Editor shortcut */}
      <GlassCard className="p-4 mb-4 border-white/10">
        <h3 className="text-sm font-semibold text-foreground mb-1">Display Nickname</h3>
        <p className="text-xs text-muted-foreground mb-3">
          Set a local nickname visible only to you. Your stranger name is still used in chats.
        </p>
        <button
          onClick={handleStartEditNickname}
          className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:border-primary/30 hover:bg-primary/5 transition-all text-sm text-foreground"
        >
          <span className="font-mono">{nickname || session?.strangerName}</span>
          <Pencil className="w-4 h-4 text-muted-foreground" />
        </button>
      </GlassCard>

      {/* About */}
      <GlassCard className="p-4 mb-4 border-white/10">
        <h3 className="text-sm font-semibold text-foreground mb-2">About Familiar Stranger</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">
          No accounts. No tracking. You are connected to strangers in the void. Once a chat ends, it becomes a read-only memory.
        </p>
      </GlassCard>

      {/* Actions */}
      <div className="flex flex-col gap-3">
        <NeonButton
          variant="accent"
          className="w-full"
          onClick={handleResetIdentity}
          isLoading={createSessionMutation.isPending}
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Reset Identity
        </NeonButton>

        <NeonButton
          variant="danger"
          className="w-full"
          onClick={() => {
            if (window.confirm("Sign out completely? You will lose your current session.")) {
              logout();
            }
          }}
        >
          Sign Out
        </NeonButton>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { Shield, Users, MessageCircle, Flag, Ban, CheckCircle, RefreshCw, Trash2 } from "lucide-react";

const API_BASE = `${import.meta.env.BASE_URL}api`.replace(/\/+/g, "/").replace(":/", "://");

function useAdminFetch<T>(path: string, password: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!password) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        headers: { "x-admin-password": password },
      });
      if (!res.ok) return;
      setData(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (password) load(); }, [password, path]);
  return { data, loading, reload: load };
}

async function adminPost(path: string, password: string, body: Record<string, unknown>) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-admin-password": password },
    body: JSON.stringify(body),
  });
  return res.json();
}

type Tab = "stats" | "users" | "reports" | "rooms";

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [inputPw, setInputPw] = useState("");
  const [authErr, setAuthErr] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("stats");
  const [banReason, setBanReason] = useState<Record<string, string>>({});
  const [actionMsg, setActionMsg] = useState<Record<string, string>>({});
  const [deleteConfirm, setDeleteConfirm] = useState<Record<string, boolean>>({});

  const { data: stats, reload: reloadStats } = useAdminFetch<{
    totalUsers: number; totalRooms: number; totalMessages: number; totalReports: number; bannedUsers: number;
  }>("/admin/stats", password);

  const { data: users, loading: usersLoading, reload: reloadUsers } = useAdminFetch<{
    id: string; name: string; language: string; totalConversations: number; totalMessages: number;
    isBanned: boolean; banReason: string | null; createdAt: string;
  }[]>("/admin/users?limit=200", password);

  const { data: reports, loading: reportsLoading, reload: reloadReports } = useAdminFetch<{
    id: string; roomId: string; reporterStrangerId: string; reportedStrangerId: string; reason: string; createdAt: string;
  }[]>("/admin/reports?limit=200", password);

  const { data: rooms, loading: roomsLoading, reload: reloadRooms } = useAdminFetch<{
    id: string; stranger1Name: string; stranger2Name: string; startedAt: string; endedAt: string | null;
  }[]>("/admin/rooms?limit=100", password);

  const handleLogin = async () => {
    setAuthErr("");
    const res = await fetch(`${API_BASE}/admin/stats`, {
      headers: { "x-admin-password": inputPw },
    });
    if (res.status === 401) { setAuthErr("Wrong password."); return; }
    setPassword(inputPw);
  };

  const setMsg = (id: string, msg: string) => setActionMsg((prev) => ({ ...prev, [id]: msg }));

  const handleBan = async (strangerId: string) => {
    const reason = banReason[strangerId] || "Admin ban";
    await adminPost("/admin/ban", password, { strangerId, reason });
    setMsg(strangerId, "Banned ✓");
    reloadUsers();
  };

  const handleUnban = async (strangerId: string) => {
    await adminPost("/admin/unban", password, { strangerId });
    setMsg(strangerId, "Unbanned ✓");
    reloadUsers();
  };

  const handleDeleteInit = (strangerId: string) => {
    setDeleteConfirm((prev) => ({ ...prev, [strangerId]: true }));
    // Auto-cancel confirm after 4 seconds
    setTimeout(() => setDeleteConfirm((prev) => ({ ...prev, [strangerId]: false })), 4000);
  };

  const handleDeleteConfirm = async (strangerId: string) => {
    await adminPost("/admin/delete", password, { strangerId });
    setMsg(strangerId, "Deleted ✓");
    setDeleteConfirm((prev) => ({ ...prev, [strangerId]: false }));
    reloadUsers();
    reloadStats();
  };

  const handleBanFromReport = async (reportedStrangerId: string) => {
    const reason = banReason[reportedStrangerId] || "Reported content";
    await adminPost("/admin/ban", password, { strangerId: reportedStrangerId, reason });
    setMsg(reportedStrangerId, "Banned ✓");
    reloadUsers();
  };

  if (!password) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 bg-[#050507]">
        <div className="w-full max-w-xs">
          <div className="flex items-center justify-center gap-2 mb-8">
            <Shield className="w-8 h-8 text-accent" />
            <h1 className="text-2xl font-bold text-foreground">Admin Panel</h1>
          </div>
          <div className="rounded-2xl p-6" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <label className="block text-xs text-muted-foreground mb-2">Password</label>
            <input
              type="password"
              value={inputPw}
              onChange={(e) => setInputPw(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              placeholder="Enter admin password"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-accent/50 mb-3"
              autoFocus
            />
            {authErr && <p className="text-destructive text-xs mb-3">{authErr}</p>}
            <button
              onClick={handleLogin}
              className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all"
              style={{ background: "rgba(255,107,53,0.15)", border: "1px solid rgba(255,107,53,0.4)", color: "#ff6b35" }}
            >
              Enter
            </button>
          </div>
        </div>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "stats", label: "Stats", icon: Shield },
    { id: "reports", label: `Reports${reports ? ` (${reports.length})` : ""}`, icon: Flag },
    { id: "users", label: `Users${users ? ` (${users.length})` : ""}`, icon: Users },
    { id: "rooms", label: "Rooms", icon: MessageCircle },
  ];

  return (
    <div className="flex flex-col h-full bg-[#050507] text-foreground overflow-hidden">
      {/* Header */}
      <header className="flex-none h-14 px-4 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-accent" />
          <h1 className="font-bold text-sm">Admin Panel</h1>
        </div>
        <button
          onClick={() => { reloadStats(); reloadUsers(); reloadReports(); reloadRooms(); }}
          className="p-1.5 rounded-lg text-muted-foreground hover:text-white transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </header>

      {/* Tabs */}
      <div className="flex-none flex border-b border-white/10 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-4 py-3 text-xs font-medium whitespace-nowrap transition-colors border-b-2 ${
              activeTab === tab.id ? "border-accent text-accent" : "border-transparent text-muted-foreground hover:text-white"
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">

        {/* ── Stats ── */}
        {activeTab === "stats" && (
          <div className="grid grid-cols-2 gap-3">
            {stats && [
              { label: "Users", value: stats.totalUsers, color: "#00d4ff" },
              { label: "Rooms", value: stats.totalRooms, color: "#ff6b35" },
              { label: "Messages", value: stats.totalMessages, color: "#a855f7" },
              { label: "Reports", value: stats.totalReports, color: "#fbbf24" },
              { label: "Banned", value: stats.bannedUsers, color: "#ef4444" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl p-4 flex flex-col" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                <span className="text-2xl font-bold" style={{ color: stat.color }}>{stat.value}</span>
                <span className="text-xs text-muted-foreground mt-1">{stat.label}</span>
              </div>
            ))}
          </div>
        )}

        {/* ── Reports ── */}
        {activeTab === "reports" && (
          <div className="space-y-3">
            {reportsLoading && <p className="text-muted-foreground text-sm">Loading...</p>}
            {reports?.length === 0 && <p className="text-muted-foreground text-sm">No reports yet.</p>}
            {reports?.map((r) => (
              <div key={r.id} className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,107,53,0.15)" }}>
                <div className="flex-1 min-w-0 mb-3">
                  <p className="text-xs text-muted-foreground font-mono truncate">Room: {r.roomId.slice(0, 12)}...</p>
                  <p className="text-xs text-muted-foreground font-mono truncate">Reported: {r.reportedStrangerId.slice(0, 16)}...</p>
                  <p className="text-sm text-foreground mt-1 font-medium">{r.reason}</p>
                  <p className="text-[10px] text-muted-foreground/60 mt-0.5">{new Date(r.createdAt).toLocaleString()}</p>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Ban reason..."
                    value={banReason[r.reportedStrangerId] ?? ""}
                    onChange={(e) => setBanReason((prev) => ({ ...prev, [r.reportedStrangerId]: e.target.value }))}
                    className="flex-1 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
                  />
                  <button
                    onClick={() => handleBanFromReport(r.reportedStrangerId)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1"
                    style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444" }}
                  >
                    <Ban className="w-3 h-3" /> Ban
                  </button>
                </div>
                {actionMsg[r.reportedStrangerId] && (
                  <p className="text-xs text-primary mt-1">{actionMsg[r.reportedStrangerId]}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ── Users ── */}
        {activeTab === "users" && (
          <div className="space-y-2">
            {usersLoading && <p className="text-muted-foreground text-sm">Loading...</p>}
            {users?.map((u) => (
              <div
                key={u.id}
                className="rounded-xl p-3"
                style={{
                  background: u.isBanned ? "rgba(239,68,68,0.07)" : "rgba(255,255,255,0.03)",
                  border: `1px solid ${u.isBanned ? "rgba(239,68,68,0.2)" : "rgba(255,255,255,0.07)"}`,
                }}
              >
                <div className="flex items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-mono text-foreground truncate">{u.name}</p>
                    <p className="text-[10px] text-muted-foreground">{u.language} · {u.totalConversations} chats · {u.totalMessages} msgs</p>
                    {u.isBanned && <p className="text-[10px] text-destructive/80 mt-0.5">⛔ Banned: {u.banReason}</p>}
                    {actionMsg[u.id] && <p className="text-[10px] text-primary mt-0.5">{actionMsg[u.id]}</p>}
                  </div>

                  {/* Action buttons */}
                  <div className="flex flex-col gap-1 shrink-0">
                    {/* Ban / Unban */}
                    {!u.isBanned ? (
                      <button
                        onClick={() => handleBan(u.id)}
                        className="px-2 py-1 rounded-lg text-[10px] font-medium flex items-center gap-1"
                        style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.25)", color: "#ef4444" }}
                      >
                        <Ban className="w-3 h-3" /> Ban
                      </button>
                    ) : (
                      <button
                        onClick={() => handleUnban(u.id)}
                        className="px-2 py-1 rounded-lg text-[10px] font-medium flex items-center gap-1"
                        style={{ background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)", color: "#22c55e" }}
                      >
                        <CheckCircle className="w-3 h-3" /> Unban
                      </button>
                    )}

                    {/* Delete — two-step confirm */}
                    {!deleteConfirm[u.id] ? (
                      <button
                        onClick={() => handleDeleteInit(u.id)}
                        className="px-2 py-1 rounded-lg text-[10px] font-medium flex items-center gap-1"
                        style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.18)", color: "rgba(239,68,68,0.7)" }}
                      >
                        <Trash2 className="w-3 h-3" /> Delete
                      </button>
                    ) : (
                      <button
                        onClick={() => handleDeleteConfirm(u.id)}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 animate-pulse"
                        style={{ background: "rgba(239,68,68,0.25)", border: "1px solid rgba(239,68,68,0.5)", color: "#ef4444" }}
                      >
                        <Trash2 className="w-3 h-3" /> Sure?
                      </button>
                    )}
                  </div>
                </div>

                {/* Ban reason input (shown below) */}
                {!u.isBanned && (
                  <input
                    type="text"
                    placeholder="Ban reason (optional)..."
                    value={banReason[u.id] ?? ""}
                    onChange={(e) => setBanReason((prev) => ({ ...prev, [u.id]: e.target.value }))}
                    className="mt-2 w-full bg-white/5 border border-white/8 rounded-lg px-2 py-1 text-[10px] text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {/* ── Rooms ── */}
        {activeTab === "rooms" && (
          <div className="space-y-2">
            {roomsLoading && <p className="text-muted-foreground text-sm">Loading...</p>}
            {rooms?.map((r) => (
              <div key={r.id} className="rounded-xl p-3" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-sm text-foreground truncate">{r.stranger1Name} <span className="text-muted-foreground">↔</span> {r.stranger2Name}</p>
                    <p className="text-[10px] text-muted-foreground">{new Date(r.startedAt).toLocaleString()}</p>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full shrink-0 ml-2 ${r.endedAt ? "text-muted-foreground bg-white/5" : "text-primary bg-primary/10"}`}>
                    {r.endedAt ? "Ended" : "Live"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Radar, MessageCircle, Settings2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import { cn } from "@/lib/utils";

import DiscoverTab from "./tabs/DiscoverTab";
import MessagesTab from "./tabs/MessagesTab";
import SettingsTab from "./tabs/SettingsTab";

type TabId = "discover" | "messages" | "settings";

export default function AppLayout() {
  const [activeTab, setActiveTab] = useState<TabId>("discover");
  const { session, isLoading } = useAuth();
  const { t } = useI18n();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !session) setLocation("/");
  }, [session, isLoading, setLocation]);

  if (isLoading || !session) return null;

  const tabs = [
    { id: "discover" as TabId, icon: Radar, labelKey: "tab.discover" },
    { id: "messages" as TabId, icon: MessageCircle, labelKey: "tab.messages" },
    { id: "settings" as TabId, icon: Settings2, labelKey: "tab.settings" },
  ];

  const renderTab = () => {
    switch (activeTab) {
      case "discover": return <DiscoverTab />;
      case "messages": return <MessagesTab />;
      case "settings": return <SettingsTab />;
    }
  };

  return (
    <div className="relative flex flex-col h-full w-full bg-background overflow-hidden">
      <div className="absolute top-[-15%] left-[-10%] w-[60%] h-[50%] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-accent/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Header */}
      <header className="flex-none h-14 border-b border-white/5 bg-background/70 backdrop-blur-xl flex items-center justify-between px-4 z-20 shrink-0">
        <div className="flex items-center gap-2.5">
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="Logo"
            className="w-8 h-8 object-contain"
            style={{ filter: "drop-shadow(0 0 6px rgba(0,212,255,0.7))" }}
          />
          <span className="font-bold text-base tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary via-white to-white">
            {t("header.brand")}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Status badge — always "Available" in AppLayout (user is not in a chat) */}
          <div className="flex items-center gap-1 text-[10px] px-2 py-1 rounded-full font-medium" style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.2)", color: "#22c55e" }}>
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            {t("chat.statusAvailable")}
          </div>
          <div className="text-[11px] px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-muted-foreground font-mono truncate max-w-[100px]">
            {session.strangerName}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 relative overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: activeTab === "discover" ? -15 : 15 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: activeTab === "discover" ? 15 : -15 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="absolute inset-0 flex flex-col overflow-y-auto"
          >
            {renderTab()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Floating Dock */}
      <div className="flex-none z-50 px-6 pb-5 pt-2">
        <nav
          className="flex justify-around items-center rounded-full px-2 py-2"
          style={{
            background: "rgba(12,12,14,0.8)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            border: "1px solid rgba(255,255,255,0.08)",
            boxShadow: "0 8px 40px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.06)",
          }}
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            const isSettings = tab.id === "settings";
            const activeColor = isSettings ? "#ff6b35" : "#00d4ff";
            const activeBg = isSettings ? "rgba(255,107,53,0.12)" : "rgba(0,212,255,0.12)";
            const activeBorder = isSettings ? "rgba(255,107,53,0.25)" : "rgba(0,212,255,0.25)";

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative flex-1 py-2.5 px-3 flex flex-col items-center justify-center transition-all duration-200 rounded-full text-[11px] font-medium outline-none select-none",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="active-nav-pill"
                    className="absolute inset-0 rounded-full"
                    style={{ background: activeBg, border: `1px solid ${activeBorder}` }}
                    transition={{ type: "spring", stiffness: 500, damping: 35 }}
                  />
                )}
                <Icon className="w-5 h-5 mb-0.5 z-10" style={isActive ? { filter: `drop-shadow(0 0 6px ${activeColor}cc)`, color: activeColor } : undefined} />
                <span className="z-10" style={isActive ? { color: activeColor } : undefined}>{t(tab.labelKey)}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Radar, MessageCircle, Settings2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

import DiscoverTab from "./tabs/DiscoverTab";
import MessagesTab from "./tabs/MessagesTab";
import SettingsTab from "./tabs/SettingsTab";

type TabId = "discover" | "messages" | "settings";

export default function AppLayout() {
  const [activeTab, setActiveTab] = useState<TabId>("discover");
  const { session, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !session) {
      setLocation("/");
    }
  }, [session, isLoading, setLocation]);

  if (isLoading || !session) return null;

  const tabs = [
    { id: "discover" as TabId, icon: Radar, label: "Discover" },
    { id: "messages" as TabId, icon: MessageCircle, label: "Messages" },
    { id: "settings" as TabId, icon: Settings2, label: "Settings" },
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
      {/* Ambient background blobs */}
      <div className="absolute top-[-15%] left-[-10%] w-[60%] h-[50%] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-accent/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Top Header */}
      <header className="flex-none h-14 border-b border-white/5 bg-background/70 backdrop-blur-xl flex items-center justify-between px-4 z-20 shrink-0">
        <div className="flex items-center gap-2.5">
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="Logo"
            className="w-8 h-8 object-contain"
            style={{ filter: "drop-shadow(0 0 6px rgba(0,212,255,0.7))" }}
          />
          <span className="font-bold text-base tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary via-white to-white">
            Familiar Stranger
          </span>
        </div>
        <div className="text-[11px] px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-muted-foreground font-mono truncate max-w-[140px]">
          {session.strangerName}
        </div>
      </header>

      {/* Main Content Area */}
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

      {/* Floating Dock Navigation */}
      <div className="flex-none pb-safe z-50 px-6 pb-5 pt-2">
        <nav
          className="flex justify-around items-center rounded-full px-2 py-2"
          style={{
            background: "rgba(12,12,14,0.75)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            border: "1px solid rgba(255,255,255,0.08)",
            boxShadow: "0 8px 40px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.06)",
          }}
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            const isDiscover = tab.id === "discover";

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
                    style={{
                      background: isDiscover
                        ? "rgba(0,212,255,0.12)"
                        : tab.id === "messages"
                        ? "rgba(0,212,255,0.12)"
                        : "rgba(255,107,53,0.12)",
                      border: `1px solid ${isDiscover ? "rgba(0,212,255,0.25)" : tab.id === "messages" ? "rgba(0,212,255,0.25)" : "rgba(255,107,53,0.25)"}`,
                    }}
                    transition={{ type: "spring", stiffness: 500, damping: 35 }}
                  />
                )}
                <Icon
                  className="w-5 h-5 mb-0.5 z-10"
                  style={
                    isActive
                      ? {
                          filter: `drop-shadow(0 0 6px ${tab.id === "settings" ? "rgba(255,107,53,0.9)" : "rgba(0,212,255,0.9)"})`,
                          color: tab.id === "settings" ? "#ff6b35" : "#00d4ff",
                        }
                      : undefined
                  }
                />
                <span
                  className="z-10"
                  style={
                    isActive
                      ? { color: tab.id === "settings" ? "#ff6b35" : "#00d4ff" }
                      : undefined
                  }
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

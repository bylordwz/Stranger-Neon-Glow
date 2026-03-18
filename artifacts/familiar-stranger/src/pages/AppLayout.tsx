import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Radar, MessageCircle, User as UserIcon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

import DiscoverTab from "./tabs/DiscoverTab";
import MessagesTab from "./tabs/MessagesTab";
import ProfileTab from "./tabs/ProfileTab";

type TabId = "discover" | "messages" | "profile";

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
    { id: "messages" as TabId, icon: MessageCircle, label: "Memories" },
    { id: "profile" as TabId, icon: UserIcon, label: "Identity" },
  ];

  const renderTab = () => {
    switch (activeTab) {
      case "discover": return <DiscoverTab />;
      case "messages": return <MessagesTab />;
      case "profile": return <ProfileTab />;
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-background flex flex-col overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary/5 rounded-full blur-[100px] pointer-events-none" />
      
      {/* Top Header */}
      <header className="flex-none h-16 border-b border-white/5 bg-background/50 backdrop-blur-md flex items-center justify-between px-4 z-20">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <img 
              src={`${import.meta.env.BASE_URL}logo.png`} 
              alt="Logo" 
              className="w-8 h-8 filter drop-shadow-[0_0_8px_rgba(0,212,255,0.6)]" 
            />
          </div>
          <span className="font-display font-bold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-white">
            Familiar Stranger
          </span>
        </div>
        <div className="text-xs px-3 py-1 rounded-full bg-white/5 border border-white/10 text-muted-foreground font-mono">
          {session.strangerName}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-hidden flex flex-col z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 flex flex-col"
          >
            {renderTab()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Floating Dock Navigation */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-sm z-50">
        <nav className="bg-card/60 backdrop-blur-2xl border border-white/10 p-2 rounded-full shadow-[0_10px_40px_rgba(0,0,0,0.8)] flex justify-between items-center">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative flex-1 py-3 px-4 flex flex-col items-center justify-center transition-colors rounded-full text-xs font-medium outline-none",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-white"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="active-nav-pill"
                    className="absolute inset-0 bg-primary/10 rounded-full border border-primary/20"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <Icon className={cn("w-5 h-5 mb-1 z-10", isActive && "drop-shadow-[0_0_8px_rgba(0,212,255,0.8)]")} />
                <span className="z-10">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

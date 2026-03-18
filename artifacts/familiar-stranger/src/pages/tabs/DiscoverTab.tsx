import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Radar, X } from "lucide-react";
import { useLocation } from "wouter";
import { useJoinQueue, useLeaveQueue } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { NeonButton } from "@/components/ui/NeonButton";

export default function DiscoverTab() {
  const [, setLocation] = useLocation();
  const { session } = useAuth();
  const [isSearching, setIsSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const joinQueueMutation = useJoinQueue();
  const leaveQueueMutation = useLeaveQueue();
  const pollIntervalRef = useRef<number | null>(null);

  const startPolling = () => {
    setIsSearching(true);
    setErrorMsg(null);
    pollQueue();
    pollIntervalRef.current = window.setInterval(pollQueue, 2500);
  };

  const stopPolling = () => {
    setIsSearching(false);
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  };

  const pollQueue = async () => {
    if (!session?.strangerId) return;
    try {
      const res = await joinQueueMutation.mutateAsync({
        data: { strangerId: session.strangerId },
      });
      if (res.status === "matched" && res.roomId) {
        stopPolling();
        setLocation(`/chat/${res.roomId}`);
      }
    } catch {
      setErrorMsg("Failed to connect to matchmaking.");
      stopPolling();
    }
  };

  const handleCancel = async () => {
    stopPolling();
    if (session?.strangerId) {
      await leaveQueueMutation.mutateAsync({ data: { strangerId: session.strangerId } }).catch(() => {});
    }
  };

  useEffect(() => () => stopPolling(), []);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 h-full relative overflow-hidden">
      {/* Ambient glow behind radar */}
      <div
        className="absolute w-64 h-64 rounded-full pointer-events-none transition-all duration-700"
        style={{
          background: isSearching
            ? "radial-gradient(circle, rgba(255,107,53,0.12) 0%, transparent 70%)"
            : "radial-gradient(circle, rgba(0,212,255,0.10) 0%, transparent 70%)",
        }}
      />

      {/* Radar ring animation */}
      <div className="relative w-48 h-48 flex items-center justify-center mb-10">
        <AnimatePresence>
          {isSearching &&
            [0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="absolute rounded-full border"
                style={{ borderColor: "rgba(255,107,53,0.5)" }}
                initial={{ width: 56, height: 56, opacity: 0.8 }}
                animate={{ width: 200, height: 200, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8, ease: "easeOut" }}
              />
            ))}
        </AnimatePresence>

        {/* Center radar circle */}
        <div
          className="relative z-10 w-24 h-24 rounded-full flex items-center justify-center transition-all duration-500"
          style={{
            background: isSearching
              ? "radial-gradient(circle, rgba(255,107,53,0.15), rgba(0,0,0,0.6))"
              : "radial-gradient(circle, rgba(0,212,255,0.12), rgba(0,0,0,0.6))",
            border: `2px solid ${isSearching ? "rgba(255,107,53,0.4)" : "rgba(0,212,255,0.3)"}`,
            boxShadow: isSearching
              ? "0 0 30px rgba(255,107,53,0.25), inset 0 0 20px rgba(255,107,53,0.05)"
              : "0 0 30px rgba(0,212,255,0.2), inset 0 0 20px rgba(0,212,255,0.04)",
          }}
        >
          <Radar
            className="w-10 h-10 transition-all duration-500"
            style={{
              color: isSearching ? "#ff6b35" : "#00d4ff",
              filter: `drop-shadow(0 0 8px ${isSearching ? "rgba(255,107,53,0.8)" : "rgba(0,212,255,0.8)"})`,
              animation: isSearching ? "radar-spin 2s linear infinite" : "none",
            }}
          />
        </div>
      </div>

      {/* Text */}
      <div className="text-center z-10 w-full max-w-xs">
        <h2 className="text-2xl font-bold mb-2 text-foreground">
          {isSearching ? "Scanning the void..." : "Find a Connection"}
        </h2>
        <p className="text-sm text-muted-foreground mb-8 leading-relaxed">
          {isSearching
            ? "Looking for another stranger. Stay anonymous, stay curious."
            : "Dive into the unknown and match with a random stranger across the network."}
        </p>

        {errorMsg && (
          <p className="text-destructive mb-4 text-sm bg-destructive/10 border border-destructive/20 px-4 py-2 rounded-xl">
            {errorMsg}
          </p>
        )}

        <AnimatePresence mode="wait">
          {!isSearching ? (
            <motion.div
              key="start"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <NeonButton
                variant="accent"
                size="lg"
                onClick={startPolling}
                className="w-full rounded-2xl"
              >
                <Radar className="w-5 h-5 mr-2" />
                Start Matchmaking
              </NeonButton>
            </motion.div>
          ) : (
            <motion.div
              key="cancel"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <NeonButton
                variant="ghost"
                size="md"
                onClick={handleCancel}
                className="w-full rounded-2xl border border-white/10 hover:border-white/20"
              >
                <X className="w-4 h-4 mr-2" />
                Cancel Search
              </NeonButton>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

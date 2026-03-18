import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Radar, X, MessageCircle } from "lucide-react";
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
  
  // Polling ref to easily clear it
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
        data: { strangerId: session.strangerId }
      });
      
      if (res.status === "matched" && res.roomId) {
        stopPolling();
        setLocation(`/chat/${res.roomId}`);
      }
    } catch (e) {
      console.error("Queue error", e);
      setErrorMsg("Failed to connect to matchmaking.");
      stopPolling();
    }
  };

  const handleCancel = async () => {
    stopPolling();
    if (session?.strangerId) {
      await leaveQueueMutation.mutateAsync({
        data: { strangerId: session.strangerId }
      }).catch(console.error);
    }
  };

  useEffect(() => {
    return () => stopPolling();
  }, []);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 h-full relative">
      <div className="relative w-64 h-64 flex items-center justify-center mb-12">
        <AnimatePresence>
          {isSearching && (
            <>
              {[1, 2, 3].map((i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 2, opacity: [0, 0.5, 0] }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  transition={{ 
                    duration: 3, 
                    repeat: Infinity, 
                    delay: i * 0.8,
                    ease: "easeOut"
                  }}
                  className="absolute inset-0 rounded-full border-2 border-accent"
                />
              ))}
            </>
          )}
        </AnimatePresence>

        <div className="z-10 relative bg-background rounded-full p-8 border border-white/5 shadow-[0_0_30px_rgba(0,0,0,0.5)] flex items-center justify-center">
          <Radar className={`w-16 h-16 ${isSearching ? "text-accent animate-radar-spin" : "text-primary"}`} />
        </div>
      </div>

      <div className="text-center z-10">
        <h2 className="text-2xl font-display font-bold mb-2">
          {isSearching ? "Scanning Signal..." : "Find a Connection"}
        </h2>
        <p className="text-muted-foreground mb-8">
          {isSearching ? "Looking for another stranger in the void." : "Dive into the void and match with a random stranger."}
        </p>

        {errorMsg && (
          <p className="text-destructive mb-4 text-sm bg-destructive/10 px-4 py-2 rounded-lg inline-block">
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
                className="rounded-full pl-6 pr-8"
              >
                <Radar className="w-5 h-5 mr-3" />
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
                className="text-muted-foreground hover:text-white"
              >
                <X className="w-5 h-5 mr-2" />
                Cancel Search
              </NeonButton>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

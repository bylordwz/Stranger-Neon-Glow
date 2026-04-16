import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { I18nProvider } from "@/contexts/I18nContext";
import { useState, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import NotFound from "@/pages/not-found";

import Landing from "@/pages/Landing";
import AppLayout from "@/pages/AppLayout";
import ChatRoom from "@/pages/ChatRoom";
import AdminPage from "@/pages/AdminPage";
import SplashScreen from "@/pages/SplashScreen";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

const SPLASH_KEY = "familiar_stranger_splash_done";

// ─── Desktop animated background ─────────────────────────────────────────────
const ORBS = [
  { w: 700, h: 700, x: "-14%", y: "-18%", color: "#00d4ff", dur: 13, kf: [0,-35,18,-12,0] },
  { w: 600, h: 600, x: "75%",  y: "65%",  color: "#ff6b35", dur: 17, kf: [0,30,-20,10,0] },
  { w: 480, h: 480, x: "55%",  y: "-22%", color: "#a855f7", dur: 15, kf: [0,-15,28,-8,0] },
  { w: 400, h: 400, x: "-8%",  y: "60%",  color: "#22d3ee", dur: 11, kf: [0,20,-14,8,0] },
  { w: 350, h: 350, x: "85%",  y: "15%",  color: "#00d4ff", dur: 19, kf: [0,-25,12,-5,0] },
];

const PARTICLES = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  x: ((i * 47 + 13) % 92) + 2,
  y: ((i * 31 + 7) % 85) + 5,
  size: (i % 3) + 1,
  dur: 7 + (i % 6) * 1.8,
  delay: (i * 0.38) % 5,
  color: i % 3 === 0 ? "#00d4ff" : i % 3 === 1 ? "#ff6b35" : "#a855f7",
  opacity: 0.18 + (i % 4) * 0.07,
}));

function DesktopBackground() {
  return (
    <>
      {/* CSS keyframes */}
      <style>{`
        @keyframes fs-scan {
          0%   { top: -3px; opacity: 0; }
          4%   { opacity: 0.7; }
          96%  { opacity: 0.4; }
          100% { top: 100%;   opacity: 0; }
        }
        @keyframes fs-particle {
          0%   { transform: translateY(0)   translateX(0);   opacity: 0; }
          8%   { opacity: 0.8; }
          88%  { opacity: 0.5; }
          100% { transform: translateY(-55vh) translateX(12px); opacity: 0; }
        }
        @keyframes fs-frame-glow {
          0%,100% { box-shadow: 0 0 0 1px rgba(255,255,255,0.05), 0 0 60px rgba(0,212,255,0.06), 0 40px 100px rgba(0,0,0,0.95); }
          50%     { box-shadow: 0 0 0 1px rgba(0,212,255,0.15), 0 0 100px rgba(0,212,255,0.18), 0 40px 100px rgba(0,0,0,0.95); }
        }
        @keyframes fs-corner {
          0%,100% { opacity: 0.25; }
          50%     { opacity: 0.65; }
        }
        @keyframes fs-grid-shift {
          0%,100% { transform: translateX(0); }
          50%     { transform: translateX(4px); }
        }
      `}</style>

      {/* Orbs */}
      <div className="hidden sm:block fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {ORBS.map((orb, i) => (
          <motion.div
            key={i}
            animate={{ y: orb.kf, x: orb.kf.map(v => v * 0.7) }}
            transition={{ duration: orb.dur, repeat: Infinity, ease: "easeInOut", repeatType: "mirror" }}
            style={{
              position: "absolute",
              left: orb.x,
              top: orb.y,
              width: orb.w,
              height: orb.h,
              borderRadius: "50%",
              background: orb.color,
              opacity: 0.055,
              filter: "blur(100px)",
            }}
          />
        ))}

        {/* Scan line */}
        <div style={{
          position: "absolute",
          left: 0, right: 0,
          height: 1.5,
          background: "linear-gradient(90deg, transparent 0%, rgba(0,212,255,0.7) 30%, rgba(0,212,255,0.9) 50%, rgba(0,212,255,0.7) 70%, transparent 100%)",
          filter: "blur(1px)",
          animation: "fs-scan 9s linear infinite",
          zIndex: 1,
        }} />

        {/* Particles */}
        {PARTICLES.map(p => (
          <div key={p.id} style={{
            position: "absolute",
            left: `${p.x}%`,
            bottom: `${p.y}%`,
            width: p.size,
            height: p.size,
            borderRadius: "50%",
            background: p.color,
            opacity: p.opacity,
            animation: `fs-particle ${p.dur}s ${p.delay}s linear infinite`,
          }} />
        ))}

        {/* Side text decorations — only on large screens */}
        <div className="hidden lg:flex absolute left-0 top-0 bottom-0 w-56 flex-col items-end justify-center pr-8 gap-6 pointer-events-none">
          {[
            { icon: "🔒", label: "End-to-End", sub: "Encrypted" },
            { icon: "🌍", label: "100+", sub: "Countries" },
            { icon: "⚡", label: "Real-Time", sub: "Matching" },
            { icon: "👤", label: "Fully", sub: "Anonymous" },
          ].map((item, i) => (
            <motion.div key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: [0.12, 0.3, 0.12], x: 0 }}
              transition={{ duration: 4, repeat: Infinity, delay: i * 0.8, ease: "easeInOut" }}
              className="flex flex-col items-end text-right"
            >
              <span className="text-xl mb-0.5">{item.icon}</span>
              <span className="text-xs font-bold text-white/30 tracking-widest uppercase">{item.label}</span>
              <span className="text-[10px] text-white/15 tracking-widest uppercase">{item.sub}</span>
            </motion.div>
          ))}
        </div>

        <div className="hidden lg:flex absolute right-0 top-0 bottom-0 w-56 flex-col items-start justify-center pl-8 gap-6 pointer-events-none">
          {[
            { icon: "🎮", label: "Play XOX", sub: "In-Chat Games" },
            { icon: "⭐", label: "Rate", sub: "Strangers" },
            { icon: "🌐", label: "17+", sub: "Languages" },
            { icon: "🛡️", label: "Safe", sub: "Moderated" },
          ].map((item, i) => (
            <motion.div key={i}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: [0.12, 0.3, 0.12], x: 0 }}
              transition={{ duration: 4, repeat: Infinity, delay: i * 0.8 + 2, ease: "easeInOut" }}
              className="flex flex-col items-start"
            >
              <span className="text-xl mb-0.5">{item.icon}</span>
              <span className="text-xs font-bold text-white/30 tracking-widest uppercase">{item.label}</span>
              <span className="text-[10px] text-white/15 tracking-widest uppercase">{item.sub}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/app" component={AppLayout} />
      <Route path="/chat/:roomId" component={ChatRoom} />
      <Route path="/adminpnl" component={AdminPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  const [splashDone, setSplashDone] = useState(() => sessionStorage.getItem(SPLASH_KEY) === "1");
  const handleSplashDone = useCallback(() => {
    sessionStorage.setItem(SPLASH_KEY, "1");
    setSplashDone(true);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <I18nProvider>
          <AuthProvider>
            <TooltipProvider>

              {/* OLED base + grid */}
              <div className="fixed inset-0 bg-[#040406] overflow-hidden" aria-hidden="true">
                <div className="absolute inset-0 opacity-[0.022]" style={{
                  backgroundImage: "linear-gradient(rgba(0,212,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,255,0.6) 1px, transparent 1px)",
                  backgroundSize: "40px 40px",
                  animation: "fs-grid-shift 12s ease-in-out infinite",
                }} />
              </div>

              {/* Desktop animated background */}
              <DesktopBackground />

              {/* Content */}
              <div className="relative z-10 flex items-center justify-center w-full h-full min-h-dvh">

                {/* Phone frame — full screen on mobile, constrained + decorated on desktop */}
                <div className="relative w-full h-dvh max-w-[430px] overflow-hidden flex flex-col"
                  style={{
                    animation: "fs-frame-glow 5s ease-in-out infinite",
                  }}
                >
                  {/* Desktop-only corner brackets */}
                  <div className="hidden sm:block absolute inset-0 pointer-events-none z-50" aria-hidden="true">
                    {/* Top-left */}
                    <svg className="absolute top-0 left-0" width="22" height="22" viewBox="0 0 22 22" style={{ animation: "fs-corner 3s ease-in-out infinite" }}>
                      <path d="M1 21 L1 1 L21 1" stroke="#00d4ff" strokeWidth="1.5" fill="none" />
                    </svg>
                    {/* Top-right */}
                    <svg className="absolute top-0 right-0" width="22" height="22" viewBox="0 0 22 22" style={{ animation: "fs-corner 3s ease-in-out infinite", animationDelay: "0.5s" }}>
                      <path d="M1 1 L21 1 L21 21" stroke="#00d4ff" strokeWidth="1.5" fill="none" />
                    </svg>
                    {/* Bottom-left */}
                    <svg className="absolute bottom-0 left-0" width="22" height="22" viewBox="0 0 22 22" style={{ animation: "fs-corner 3s ease-in-out infinite", animationDelay: "1s" }}>
                      <path d="M1 1 L1 21 L21 21" stroke="#ff6b35" strokeWidth="1.5" fill="none" />
                    </svg>
                    {/* Bottom-right */}
                    <svg className="absolute bottom-0 right-0" width="22" height="22" viewBox="0 0 22 22" style={{ animation: "fs-corner 3s ease-in-out infinite", animationDelay: "1.5s" }}>
                      <path d="M21 1 L21 21 L1 21" stroke="#ff6b35" strokeWidth="1.5" fill="none" />
                    </svg>
                  </div>

                  {!splashDone && <SplashScreen onDone={handleSplashDone} />}
                  <Router />
                </div>
              </div>

              <Toaster />
            </TooltipProvider>
          </AuthProvider>
        </I18nProvider>
      </WouterRouter>
    </QueryClientProvider>
  );
}

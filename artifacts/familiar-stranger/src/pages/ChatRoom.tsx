import React, { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { ArrowLeft, Send, AlertTriangle, Lock, Star, Flag, Clock, ThumbsUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import XoxGame, { parseXox } from "@/components/XoxGame";
import { formatDistanceToNow } from "date-fns";
import { tr as trLocale, enUS } from "date-fns/locale";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import {
  useGetMessages,
  useSendMessage,
  useEndConversation,
  useGetRoomInfo,
  useVoteConversation,
  useRateConversation,
  useReportConversation,
  getGetMessagesQueryKey,
  getGetRoomInfoQueryKey,
} from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { NeonButton } from "@/components/ui/NeonButton";

const CHAT_TIMER_SECONDS = 60;

export default function ChatRoom() {
  const [, params] = useRoute("/chat/:roomId");
  const roomId = params?.roomId ?? "";
  const [, setLocation] = useLocation();
  const { session } = useAuth();
  const { t, language } = useI18n();
  const locale = language === "tr" ? trLocale : enUS;

  const [content, setContent] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(CHAT_TIMER_SECONDS);
  const [timerDone, setTimerDone] = useState(false);
  const [fileBlocked, setFileBlocked] = useState(false);
  const [xoxOpen, setXoxOpen] = useState(false);

  // Vote modal state
  const [voteModalOpen, setVoteModalOpen] = useState(false);
  const [myVote, setMyVote] = useState<"continue" | "close" | null>(null);
  const [voteStatus, setVoteStatus] = useState<"idle" | "waiting" | "saved" | "ended">("idle");

  // Report sub-form (inside vote modal)
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportSent, setReportSent] = useState(false);

  // Rating modal state
  const [ratingOpen, setRatingOpen] = useState(false);
  const [selectedRating, setSelectedRating] = useState(0);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const timerIntervalRef = useRef<number | null>(null);

  const ratedKey = `familiar_stranger_rated_${roomId}`;

  const navigateHome = (delay = 0) => {
    setTimeout(() => setLocation("/app"), delay);
  };

  const openRatingOrHome = () => {
    if (!localStorage.getItem(ratedKey)) {
      setRatingOpen(true);
    } else {
      navigateHome(400);
    }
  };

  const { data: roomInfo } = useGetRoomInfo(roomId, {
    query: {
      enabled: !!roomId,
      queryKey: getGetRoomInfoQueryKey(roomId),
      refetchInterval: 2000,
    },
  });

  const { data: messages, refetch: refetchMessages } = useGetMessages(roomId, {
    query: {
      enabled: !!roomId,
      queryKey: getGetMessagesQueryKey(roomId),
      refetchInterval: 2000,
    },
  });

  const sendMessageMutation = useSendMessage({
    mutation: { onSuccess: () => { setContent(""); refetchMessages(); } },
  });

  // End chat (AlertTriangle button)
  const endChatMutation = useEndConversation({
    mutation: {
      onSuccess: () => openRatingOrHome(),
    },
  });

  // Vote continue / close
  const voteMutation = useVoteConversation({
    mutation: {
      onSuccess: (data) => {
        if (data.result === "saved") {
          // Both voted continue → stay in chat, close modal
          setVoteStatus("saved");
          setTimeout(() => {
            setVoteModalOpen(false);
            setVoteStatus("idle");
          }, 2000);
        } else if (data.result === "waiting") {
          setVoteStatus("waiting");
        } else if (data.result === "closed") {
          // I pressed Close → leave vote modal, show rating
          setVoteModalOpen(false);
          setMyVote(null);
          openRatingOrHome();
        }
      },
    },
  });

  // Rating
  const rateMutation = useRateConversation({
    mutation: {
      onSuccess: () => {
        setRatingSubmitted(true);
        localStorage.setItem(ratedKey, "1");
        setTimeout(() => {
          setRatingOpen(false);
          navigateHome(300);
        }, 1500);
      },
    },
  });

  // Report
  const reportMutation = useReportConversation({
    mutation: {
      onSuccess: () => {
        setReportSent(true);
        setTimeout(() => { setReportOpen(false); setReportReason(""); }, 2000);
      },
    },
  });

  // Timer: count down from room.startedAt
  useEffect(() => {
    if (!roomInfo?.startedAt) return;
    const startedAt = new Date(roomInfo.startedAt).getTime();

    const tick = () => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      const remaining = Math.max(0, CHAT_TIMER_SECONDS - elapsed);
      setSecondsLeft(remaining);
      if (remaining === 0) setTimerDone(true);
    };

    tick();
    timerIntervalRef.current = window.setInterval(tick, 1000);
    return () => { if (timerIntervalRef.current) clearInterval(timerIntervalRef.current); };
  }, [roomInfo?.startedAt]);

  // Watch for partner's vote while we are waiting
  useEffect(() => {
    if (myVote !== "continue") return;
    if (roomInfo?.isSaved) {
      setVoteStatus("saved");
      setTimeout(() => {
        setVoteModalOpen(false);
        setVoteStatus("idle");
      }, 2000);
    } else if (roomInfo?.endedAt) {
      // Partner voted Close
      setVoteModalOpen(false);
      setMyVote(null);
      openRatingOrHome();
    }
  }, [roomInfo?.isSaved, roomInfo?.endedAt, myVote]);

  // Show rating when chat ends (e.g. room polling detects endedAt)
  useEffect(() => {
    if (roomInfo?.endedAt && !voteModalOpen && !ratingOpen && !ratingSubmitted && !localStorage.getItem(ratedKey)) {
      setRatingOpen(true);
    }
  }, [roomInfo?.endedAt]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!roomId || !session) return null;

  const isStranger1 = roomInfo?.stranger1Id === session.strangerId;
  const myVoteField = isStranger1 ? roomInfo?.continueVote1 : roomInfo?.continueVote2;

  const matchedName =
    roomInfo
      ? (isStranger1 ? roomInfo.stranger2Name : roomInfo.stranger1Name)
      : messages?.find((m) => m.strangerId !== session.strangerId)?.strangerName ?? "...";

  const isEnded = !!roomInfo?.endedAt;
  const timerDisplay = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || sendMessageMutation.isPending || isEnded) return;
    sendMessageMutation.mutate({ roomId, data: { strangerId: session.strangerId, content: content.trim() } });
  };

  const handleEndChat = () => {
    if (window.confirm(t("chat.confirmEnd"))) {
      endChatMutation.mutate({ roomId, data: { strangerId: session.strangerId } });
    }
  };

  const handleVote = (vote: "continue" | "close") => {
    setMyVote(vote);
    voteMutation.mutate({ roomId, data: { strangerId: session.strangerId, vote } });
  };

  const handleReport = () => {
    if (!reportReason.trim()) return;
    reportMutation.mutate({ roomId, data: { reporterStrangerId: session.strangerId, reason: reportReason.trim() } });
  };

  const handleRate = () => {
    rateMutation.mutate({ roomId, data: { raterStrangerId: session.strangerId, score: selectedRating } });
  };

  // Block file / image paste and drag-drop
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].kind === "file") {
        e.preventDefault();
        setFileBlocked(true);
        setTimeout(() => setFileBlocked(false), 2500);
        return;
      }
    }
  };

  const blockDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.types.includes("Files")) {
      setFileBlocked(true);
      setTimeout(() => setFileBlocked(false), 2500);
    }
    e.dataTransfer.dropEffect = "none";
  };

  const sendXoxMessage = (xoxContent: string) => {
    sendMessageMutation.mutate({ roomId, data: { strangerId: session.strangerId, content: xoxContent } });
  };

  const handleSkipRating = () => {
    localStorage.setItem(ratedKey, "1");
    setRatingOpen(false);
    navigateHome(300);
  };

  return (
    <div className="flex flex-col h-full bg-background relative">

      {/* ─── VOTE MODAL ─────────────────────────────────────────── */}
      <AnimatePresence>
        {voteModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="absolute inset-0 z-50 flex flex-col"
            style={{ background: "rgba(5,5,7,0.97)", backdropFilter: "blur(12px)" }}
          >
            <div className="flex-none p-5 border-b border-white/10 text-center">
              <h2 className="text-lg font-bold text-foreground">{t("chat.voteTitle")}</h2>
              <p className="text-xs text-muted-foreground mt-0.5 font-mono">{matchedName}</p>
            </div>

            {/* Conversation preview */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {messages?.slice(-20).map((msg) => {
                const isMe = msg.strangerId === session.strangerId;
                return (
                  <div key={msg.id} className={cn("flex", isMe ? "justify-end" : "justify-start")}>
                    <div
                      className="max-w-[82%] px-3 py-1.5 rounded-2xl text-sm"
                      style={
                        isMe
                          ? { background: "rgba(0,212,255,0.14)", border: "1px solid rgba(0,212,255,0.3)", color: "#ddf6ff" }
                          : { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", color: "#e4e4e7" }
                      }
                    >
                      {msg.content}
                    </div>
                  </div>
                );
              })}
              {(!messages || messages.length === 0) && (
                <p className="text-center text-xs text-muted-foreground py-8">{language === "tr" ? "Henüz mesaj yok." : "No messages yet."}</p>
              )}
            </div>

            {/* Vote actions */}
            <div className="flex-none p-4 space-y-3 border-t border-white/10">
              {voteStatus === "idle" && !myVote && (
                <>
                  <NeonButton className="w-full rounded-2xl" size="lg" onClick={() => handleVote("continue")} disabled={voteMutation.isPending}>
                    <ThumbsUp className="w-4 h-4 mr-2" />
                    {t("chat.voteContinue")}
                  </NeonButton>
                  <NeonButton variant="danger" className="w-full rounded-2xl" size="lg" onClick={() => handleVote("close")} disabled={voteMutation.isPending}>
                    {t("chat.voteClose")}
                  </NeonButton>
                </>
              )}

              {myVote === "continue" && voteStatus === "waiting" && (
                <div className="text-center py-4">
                  <div className="flex justify-center space-x-1.5 mb-3">
                    {[0, 1, 2].map((i) => (
                      <motion.div key={i} className="w-2 h-2 rounded-full bg-primary"
                        animate={{ y: [0, -6, 0] }} transition={{ duration: 0.65, repeat: Infinity, delay: i * 0.15 }} />
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground">{t("chat.voteWaiting")}</p>
                </div>
              )}

              {voteStatus === "saved" && (
                <div className="text-center py-4 text-primary font-semibold">{t("chat.voteSaved")}</div>
              )}

              {/* Report section */}
              {!reportSent && (voteStatus === "idle" || voteStatus === "waiting") && (
                <div className="mt-1">
                  {!reportOpen ? (
                    <button onClick={() => setReportOpen(true)} className="w-full text-xs text-muted-foreground/60 hover:text-destructive/70 transition-colors py-1.5 flex items-center justify-center gap-1">
                      <Flag className="w-3 h-3" /> {t("chat.report")}
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <textarea
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                        placeholder={t("chat.reportReason")}
                        rows={2}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-destructive/40 resize-none"
                      />
                      <div className="flex gap-2">
                        <NeonButton variant="danger" size="sm" className="flex-1 rounded-xl" onClick={handleReport} disabled={reportMutation.isPending || !reportReason.trim()}>
                          {t("chat.reportSubmit")}
                        </NeonButton>
                        <button onClick={() => setReportOpen(false)} className="flex-1 text-xs text-muted-foreground py-1">{t("chat.reportCancel")}</button>
                      </div>
                    </div>
                  )}
                </div>
              )}
              {reportSent && <p className="text-center text-xs text-primary">{t("chat.reportSent")}</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── RATING MODAL ───────────────────────────────────────── */}
      <AnimatePresence>
        {ratingOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="absolute inset-0 z-40 flex items-center justify-center p-6"
            style={{ background: "rgba(5,5,7,0.92)", backdropFilter: "blur(12px)" }}
          >
            <motion.div
              initial={{ scale: 0.88, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.88, y: 20 }}
              transition={{ duration: 0.28, ease: [0.34, 1.56, 0.64, 1] }}
              className="w-full max-w-sm rounded-3xl p-6"
              style={{ background: "rgba(14,14,18,0.98)", border: "1px solid rgba(255,255,255,0.1)" }}
            >
              <div className="text-center mb-5">
                <h3 className="text-base font-bold text-foreground mb-1">{t("chat.rateTitle")}</h3>
                <p className="text-xs text-muted-foreground font-mono">{matchedName}</p>
              </div>

              {ratingSubmitted ? (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center text-primary text-sm py-4 font-semibold">
                  {t("chat.rated")} ✓
                </motion.p>
              ) : (
                <>
                  <div className="flex justify-center gap-3 mb-6">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => setSelectedRating(star)}
                        className="transition-all hover:scale-125 active:scale-95"
                      >
                        <Star
                          className="w-9 h-9 transition-all duration-150"
                          style={{
                            color: star <= selectedRating ? "#fbbf24" : "rgba(255,255,255,0.18)",
                            fill: star <= selectedRating ? "#fbbf24" : "none",
                            filter: star <= selectedRating ? "drop-shadow(0 0 6px rgba(251,191,36,0.7))" : "none",
                          }}
                        />
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-col gap-2">
                    <NeonButton
                      className="w-full rounded-2xl"
                      onClick={handleRate}
                      disabled={selectedRating === 0 || rateMutation.isPending}
                    >
                      {t("chat.rateSubmit")}
                    </NeonButton>
                    <button
                      onClick={handleSkipRating}
                      className="w-full text-sm text-muted-foreground/60 hover:text-muted-foreground py-2 transition-colors"
                    >
                      {t("chat.rateSkip")}
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── HEADER ─────────────────────────────────────────────── */}
      <header className="flex-none h-14 px-3 flex items-center justify-between border-b border-white/10 bg-card/80 backdrop-blur-xl z-20 sticky top-0 shrink-0 gap-2">
        <button
          onClick={() => setLocation("/app")}
          className="p-2 rounded-full hover:bg-white/10 text-muted-foreground hover:text-white transition-colors shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-foreground text-sm truncate max-w-[120px]">{matchedName}</span>
            <span
              className="flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded-full shrink-0"
              style={{ background: "rgba(0,212,255,0.1)", color: "#00d4ff", border: "1px solid rgba(0,212,255,0.2)" }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
              {t("chat.statusInChat")}
            </span>
          </div>
          <div className="flex items-center gap-1 mt-0.5">
            <Lock className="w-2.5 h-2.5 text-muted-foreground/50" />
            <span className="text-[10px] font-mono text-muted-foreground/50">{t("chat.encryptedLine")}</span>
            {isEnded && <span className="text-[10px] ml-1 text-destructive/70">• {language === "tr" ? "Sona Erdi" : "Ended"}</span>}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Timer or Vote button */}
          {!isEnded && (
            timerDone ? (
              <motion.button
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => setVoteModalOpen(true)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold transition-all"
                style={{
                  background: myVoteField ? "rgba(0,212,255,0.15)" : "rgba(255,107,53,0.15)",
                  border: `1px solid ${myVoteField ? "rgba(0,212,255,0.4)" : "rgba(255,107,53,0.4)"}`,
                  color: myVoteField ? "#00d4ff" : "#ff6b35",
                  boxShadow: `0 0 12px ${myVoteField ? "rgba(0,212,255,0.2)" : "rgba(255,107,53,0.25)"}`,
                  animation: !myVoteField ? "pulse 2s infinite" : "none",
                }}
              >
                <ThumbsUp className="w-3.5 h-3.5" />
                <span>{myVoteField ? "✓" : t("chat.voteContinue")}</span>
              </motion.button>
            ) : (
              <div
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-mono"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}
              >
                <Clock className="w-3 h-3 text-muted-foreground/60" />
                <span className="text-muted-foreground tabular-nums">{timerDisplay}</span>
              </div>
            )
          )}

          {!isEnded && (
            <button
              onClick={handleEndChat}
              className="p-2 rounded-full text-destructive/70 hover:bg-destructive/10 hover:text-destructive transition-colors"
            >
              <AlertTriangle className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Disclaimer */}
      <div className="flex-none px-4 py-1.5 text-center border-b border-white/5" style={{ background: "rgba(255,255,255,0.015)" }}>
        <p className="text-[10px] text-muted-foreground/40 leading-relaxed">{t("chat.disclaimer")}</p>
      </div>

      {/* File-blocked toast */}
      <AnimatePresence>
        {fileBlocked && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap"
            style={{ background: "rgba(239,68,68,0.18)", border: "1px solid rgba(239,68,68,0.35)", color: "#fca5a5", boxShadow: "0 4px 20px rgba(0,0,0,0.5)" }}
          >
            {language === "tr" ? "📎 Dosya ve fotoğraf paylaşımı devre dışı." : "📎 File & photo sharing is disabled."}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── MESSAGES ───────────────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto p-4 space-y-3" onDragOver={blockDrop} onDrop={blockDrop}>
        {messages?.filter(m => !m.content.startsWith("__XOX__:")).map((msg, idx) => {
          const visibleMsgs = messages.filter(m => !m.content.startsWith("__XOX__:"));
          const isMe = msg.strangerId === session.strangerId;
          const prev = visibleMsgs[idx - 1];
          const showName = !isMe && (!prev || prev.strangerId !== msg.strangerId);

          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.18 }}
              className={cn("flex flex-col", isMe ? "items-end" : "items-start")}
            >
              {showName && (
                <span className="text-[11px] text-muted-foreground ml-1 mb-1 font-mono">{msg.strangerName}</span>
              )}
              <div
                className={cn("max-w-[78%] px-3.5 py-2 text-sm shadow-sm", !isMe && "rounded-2xl rounded-bl-sm bg-card border border-white/10 text-foreground")}
                style={
                  isMe
                    ? { background: "rgba(0,212,255,0.14)", border: "1px solid rgba(0,212,255,0.32)", color: "#ddf6ff", borderRadius: "18px 18px 4px 18px", boxShadow: "0 2px 10px rgba(0,212,255,0.08)" }
                    : undefined
                }
              >
                {msg.content}
              </div>
              <span className="text-[10px] text-muted-foreground/40 mt-0.5 px-1">
                {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true, locale })}
              </span>
            </motion.div>
          );
        })}
        <div ref={messagesEndRef} className="h-1" />
      </main>

      {/* ─── XOX GAME OVERLAY ───────────────────────────────────── */}
      <AnimatePresence>
        {xoxOpen && (
          <XoxGame
            messages={messages ?? []}
            myStrangerId={session.strangerId}
            onSendMessage={sendXoxMessage}
            onClose={() => setXoxOpen(false)}
            language={language}
          />
        )}
      </AnimatePresence>

      {/* ─── INPUT ──────────────────────────────────────────────── */}
      <footer className="flex-none p-3 bg-background/80 backdrop-blur-xl border-t border-white/10 sticky bottom-0">
        {isEnded ? (
          <div className="text-center text-xs text-muted-foreground py-2 px-4 bg-white/5 rounded-2xl border border-white/10">
            {language === "tr" ? "Bu sohbet sona erdi." : "This chat has ended."}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {/* XOX game button */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={() => setXoxOpen(true)}
              title={language === "tr" ? "XOX Oyunu Başlat" : "Start XOX Game"}
              className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all"
              style={{
                background: "rgba(168,85,247,0.12)",
                border: "1px solid rgba(168,85,247,0.35)",
                color: "#a855f7",
                boxShadow: "0 0 10px rgba(168,85,247,0.15)",
              }}
            >
              ✕○
            </motion.button>

            <form
              onSubmit={handleSend}
              className="flex-1 flex items-center gap-2 bg-card border border-white/10 rounded-full p-1 pl-4 focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20 transition-all"
            >
              <input
                type="text"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={t("chat.transmit")}
                className="flex-1 bg-transparent border-none text-foreground text-sm focus:outline-none placeholder:text-muted-foreground"
                autoComplete="off"
                onPaste={handlePaste}
              />
              <NeonButton
                type="submit"
                size="sm"
                className="rounded-full w-9 h-9 p-0 flex items-center justify-center shrink-0"
                disabled={!content.trim() || sendMessageMutation.isPending}
              >
                <Send className="w-4 h-4 ml-0.5" />
              </NeonButton>
            </form>
          </div>
        )}
      </footer>
    </div>
  );
}

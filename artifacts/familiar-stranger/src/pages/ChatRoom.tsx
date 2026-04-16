import React, { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { ArrowLeft, Send, AlertTriangle, Lock, Star, Flag, Clock, ThumbsUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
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

  const { data: roomInfo, refetch: refetchRoom } = useGetRoomInfo(roomId, {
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

  const endChatMutation = useEndConversation({
    mutation: {
      onSuccess: () => {
        if (!localStorage.getItem(ratedKey)) setRatingOpen(true);
      },
    },
  });

  const voteMutation = useVoteConversation({
    mutation: {
      onSuccess: (data) => {
        if (data.result === "saved") {
          setVoteStatus("saved");
          setTimeout(() => { setVoteModalOpen(false); setVoteStatus("idle"); }, 2500);
        } else if (data.result === "waiting") {
          setVoteStatus("waiting");
        } else if (data.result === "closed") {
          setVoteStatus("ended");
          if (!localStorage.getItem(ratedKey)) setRatingOpen(true);
        }
      },
    },
  });

  const rateMutation = useRateConversation({
    mutation: {
      onSuccess: () => {
        setRatingSubmitted(true);
        localStorage.setItem(ratedKey, "1");
        setTimeout(() => setRatingOpen(false), 1500);
      },
    },
  });

  const reportMutation = useReportConversation({
    mutation: {
      onSuccess: () => {
        setReportSent(true);
        setTimeout(() => { setReportOpen(false); setReportReason(""); }, 2000);
      },
    },
  });

  // Timer: count down from startedAt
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

  // Watch for partner's vote (if we already voted continue)
  useEffect(() => {
    if (myVote !== "continue") return;
    if (roomInfo?.isSaved) {
      setVoteStatus("saved");
      setTimeout(() => { setVoteModalOpen(false); setVoteStatus("idle"); }, 2500);
    } else if (roomInfo?.endedAt) {
      setVoteStatus("ended");
    }
  }, [roomInfo?.isSaved, roomInfo?.endedAt, myVote]);

  // Show rating when chat ends (not already rated)
  useEffect(() => {
    if (roomInfo?.endedAt && !localStorage.getItem(ratedKey) && !ratingOpen && !ratingSubmitted) {
      setRatingOpen(true);
    }
  }, [roomInfo?.endedAt]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!roomId || !session) return null;

  const isStranger1 = roomInfo?.stranger1Id === session.strangerId;
  const myVoteField = isStranger1 ? roomInfo?.continueVote1 : roomInfo?.continueVote2;

  const matchedName = roomInfo
    ? (isStranger1 ? roomInfo.stranger2Name : roomInfo.stranger1Name)
    : messages?.find((m) => m.strangerId !== session.strangerId)?.strangerName ?? t("chat.unknown");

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

  return (
    <div className="flex flex-col h-full bg-background relative">
      {/* VOTE MODAL */}
      <AnimatePresence>
        {voteModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex flex-col"
            style={{ background: "rgba(5,5,7,0.97)" }}
          >
            <div className="flex-none p-4 border-b border-white/10">
              <h2 className="text-lg font-bold text-center text-foreground">{t("chat.voteTitle")}</h2>
              <p className="text-xs text-muted-foreground text-center mt-1">{matchedName}</p>
            </div>

            {/* Conversation preview */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {messages?.slice(-20).map((msg) => {
                const isMe = msg.strangerId === session.strangerId;
                return (
                  <div key={msg.id} className={cn("flex", isMe ? "justify-end" : "justify-start")}>
                    <div
                      className={cn("max-w-[80%] px-3 py-1.5 rounded-2xl text-sm")}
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
            </div>

            {/* Vote actions */}
            <div className="flex-none p-4 space-y-3 border-t border-white/10">
              {voteStatus === "idle" && !myVote && (
                <>
                  <NeonButton
                    className="w-full rounded-2xl"
                    size="lg"
                    onClick={() => handleVote("continue")}
                    disabled={voteMutation.isPending}
                  >
                    <ThumbsUp className="w-4 h-4 mr-2" />
                    {t("chat.voteContinue")}
                  </NeonButton>
                  <NeonButton
                    variant="danger"
                    className="w-full rounded-2xl"
                    size="lg"
                    onClick={() => handleVote("close")}
                    disabled={voteMutation.isPending}
                  >
                    {t("chat.voteClose")}
                  </NeonButton>
                </>
              )}

              {(myVote === "continue" && voteStatus === "waiting") && (
                <div className="text-center py-3">
                  <div className="flex justify-center space-x-1.5 mb-2">
                    {[0, 1, 2].map((i) => (
                      <motion.div key={i} className="w-2 h-2 rounded-full bg-primary"
                        animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }} />
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground">{t("chat.voteWaiting")}</p>
                </div>
              )}

              {voteStatus === "saved" && (
                <div className="text-center py-3 text-primary font-semibold">{t("chat.voteSaved")}</div>
              )}

              {voteStatus === "ended" && (
                <div className="text-center py-3 text-destructive/80 text-sm">{t("chat.voteEnded")}</div>
              )}

              {/* Report section */}
              {!reportSent ? (
                <div className="mt-1">
                  {!reportOpen ? (
                    <button onClick={() => setReportOpen(true)} className="w-full text-xs text-muted-foreground/60 hover:text-destructive/70 transition-colors py-1 flex items-center justify-center gap-1">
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
              ) : (
                <p className="text-center text-xs text-primary">{t("chat.reportSent")}</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* RATING MODAL */}
      <AnimatePresence>
        {ratingOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="absolute inset-x-0 bottom-0 z-40 p-4"
            style={{ background: "linear-gradient(to top, rgba(5,5,7,0.99) 80%, transparent)" }}
          >
            <div className="rounded-3xl p-5" style={{ background: "rgba(15,15,20,0.95)", border: "1px solid rgba(255,255,255,0.1)" }}>
              <h3 className="text-base font-bold text-center text-foreground mb-1">{t("chat.rateTitle")}</h3>
              <p className="text-xs text-muted-foreground text-center mb-4">{matchedName}</p>

              {ratingSubmitted ? (
                <p className="text-center text-primary text-sm py-2">{t("chat.rated")}</p>
              ) : (
                <>
                  <div className="flex justify-center gap-3 mb-4">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button key={star} onClick={() => setSelectedRating(star)} className="transition-transform hover:scale-110">
                        <Star
                          className="w-8 h-8"
                          style={{
                            color: star <= selectedRating ? "#fbbf24" : "rgba(255,255,255,0.2)",
                            fill: star <= selectedRating ? "#fbbf24" : "none",
                          }}
                        />
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <NeonButton
                      className="flex-1 rounded-2xl"
                      onClick={handleRate}
                      disabled={selectedRating === 0 || rateMutation.isPending}
                    >
                      {t("chat.rateSubmit")}
                    </NeonButton>
                    <button
                      onClick={() => { setRatingOpen(false); localStorage.setItem(ratedKey, "1"); }}
                      className="flex-1 text-xs text-muted-foreground py-2"
                    >
                      {t("chat.rateSkip")}
                    </button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="flex-none h-14 px-3 flex items-center justify-between border-b border-white/10 bg-card/80 backdrop-blur-xl z-20 sticky top-0 shrink-0 gap-2">
        <button onClick={() => setLocation("/app")} className="p-2 rounded-full hover:bg-white/10 text-muted-foreground hover:text-white transition-colors shrink-0">
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-foreground text-sm truncate max-w-[140px]">{matchedName}</span>
            <span className="flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{ background: "rgba(0,212,255,0.1)", color: "#00d4ff", border: "1px solid rgba(0,212,255,0.2)" }}>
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

        <div className="flex items-center gap-1 shrink-0">
          {/* Timer / Vote button */}
          {!isEnded && (
            timerDone ? (
              <motion.button
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setVoteModalOpen(true)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold transition-all"
                style={{
                  background: myVoteField ? "rgba(0,212,255,0.15)" : "rgba(255,107,53,0.15)",
                  border: `1px solid ${myVoteField ? "rgba(0,212,255,0.4)" : "rgba(255,107,53,0.4)"}`,
                  color: myVoteField ? "#00d4ff" : "#ff6b35",
                  boxShadow: `0 0 12px ${myVoteField ? "rgba(0,212,255,0.2)" : "rgba(255,107,53,0.2)"}`,
                }}
              >
                <ThumbsUp className="w-3.5 h-3.5" />
                {myVoteField ? "✓" : t("chat.voteContinue")}
              </motion.button>
            ) : (
              <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-mono" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <Clock className="w-3 h-3 text-muted-foreground/60" />
                <span className="text-muted-foreground">{timerDisplay}</span>
              </div>
            )
          )}

          {!isEnded && (
            <button onClick={handleEndChat} className="p-2 rounded-full text-destructive hover:bg-destructive/10 transition-colors">
              <AlertTriangle className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Disclaimer */}
      <div className="flex-none px-4 py-1.5 text-center text-[10px] text-muted-foreground/40 border-b border-white/5">
        {t("chat.disclaimer")}
      </div>

      {/* Messages */}
      <main className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages?.map((msg, idx) => {
          const isMe = msg.strangerId === session.strangerId;
          const prev = messages[idx - 1];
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
                className={cn("max-w-[78%] px-3.5 py-2 text-sm shadow-sm", isMe ? "rounded-2xl rounded-br-sm" : "rounded-2xl rounded-bl-sm bg-card border border-white/10 text-foreground")}
                style={
                  isMe
                    ? { background: "rgba(0,212,255,0.14)", border: "1px solid rgba(0,212,255,0.32)", color: "#ddf6ff", boxShadow: "0 2px 10px rgba(0,212,255,0.08)" }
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

      {/* Input */}
      <footer className="flex-none p-3 bg-background/80 backdrop-blur-xl border-t border-white/10 sticky bottom-0">
        {isEnded ? (
          <div className="text-center text-xs text-muted-foreground py-2 px-4 bg-white/5 rounded-2xl border border-white/10">
            {language === "tr" ? "Bu sohbet sona erdi." : "This chat has ended."}
          </div>
        ) : (
          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 bg-card border border-white/10 rounded-full p-1 pl-4 focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20 transition-all"
          >
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={t("chat.transmit")}
              className="flex-1 bg-transparent border-none text-foreground text-sm focus:outline-none placeholder:text-muted-foreground"
              autoComplete="off"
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
        )}
      </footer>
    </div>
  );
}

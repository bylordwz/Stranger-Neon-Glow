import React, { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { ArrowLeft, Send, AlertTriangle, Lock } from "lucide-react";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { tr as trLocale, enUS } from "date-fns/locale";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import {
  useGetMessages,
  useSendMessage,
  useEndConversation,
  useGetRoomInfo,
  getGetMessagesQueryKey,
  getGetRoomInfoQueryKey,
} from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { NeonButton } from "@/components/ui/NeonButton";

export default function ChatRoom() {
  const [, params] = useRoute("/chat/:roomId");
  const roomId = params?.roomId ?? "";
  const [, setLocation] = useLocation();
  const { session } = useAuth();
  const { t, language } = useI18n();
  const locale = language === "tr" ? trLocale : enUS;

  const [content, setContent] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: roomInfo } = useGetRoomInfo(roomId, {
    query: { enabled: !!roomId, queryKey: getGetRoomInfoQueryKey(roomId) },
  });

  const { data: messages, isLoading, refetch } = useGetMessages(roomId, {
    query: { enabled: !!roomId, refetchInterval: 2000, queryKey: getGetMessagesQueryKey(roomId) },
  });

  const sendMessageMutation = useSendMessage({
    mutation: { onSuccess: () => { setContent(""); refetch(); } },
  });

  const endChatMutation = useEndConversation({
    mutation: { onSuccess: () => setLocation("/app") },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!roomId || !session) return null;

  // Derive matched name from room info (available immediately, before any messages)
  const matchedName = roomInfo
    ? roomInfo.stranger1Id === session.strangerId
      ? roomInfo.stranger2Name
      : roomInfo.stranger1Name
    : messages?.find((m) => m.strangerId !== session.strangerId)?.strangerName
      ?? t("chat.unknown");

  const isEnded = !!roomInfo?.endedAt;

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

  return (
    <div className="flex flex-col h-full bg-background relative">
      {/* Header */}
      <header className="flex-none h-14 px-3 flex items-center justify-between border-b border-white/10 bg-card/80 backdrop-blur-xl z-20 sticky top-0 shrink-0 gap-2">
        <button
          onClick={() => setLocation("/app")}
          className="p-2 rounded-full hover:bg-white/10 text-muted-foreground hover:text-white transition-colors shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center flex-1 min-w-0">
          <span className="font-bold text-foreground text-sm truncate max-w-full">{matchedName}</span>
          <div className="flex items-center gap-1 mt-0.5">
            <Lock className="w-2.5 h-2.5" style={{ color: "#00d4ff" }} />
            <span className="text-[10px] font-mono" style={{ color: "#00d4ff" }}>
              {t("chat.encryptedLine")}
            </span>
            {isEnded && (
              <span className="text-[10px] ml-1 text-destructive/80">
                {language === "tr" ? "• Sona Erdi" : "• Ended"}
              </span>
            )}
          </div>
        </div>

        {!isEnded ? (
          <button
            onClick={handleEndChat}
            className="p-2 rounded-full text-destructive hover:bg-destructive/10 transition-colors shrink-0"
            title={t("chat.endChat")}
          >
            <AlertTriangle className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-9 shrink-0" />
        )}
      </header>

      {/* Messages */}
      <main className="flex-1 overflow-y-auto p-4 space-y-3">
        {isLoading && !messages && (
          <div className="flex justify-center py-10">
            <div className="flex space-x-1.5">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className="w-2 h-2 rounded-full bg-primary"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                />
              ))}
            </div>
          </div>
        )}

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
                    ? {
                        background: "rgba(0,212,255,0.14)",
                        border: "1px solid rgba(0,212,255,0.32)",
                        color: "#ddf6ff",
                        boxShadow: "0 2px 10px rgba(0,212,255,0.08)",
                      }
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
            {language === "tr" ? "Bu sohbet sona erdi. Sadece okunabilir." : "This chat has ended. Read-only."}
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

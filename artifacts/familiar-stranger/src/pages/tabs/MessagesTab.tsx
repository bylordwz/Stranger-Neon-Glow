import React from "react";
import { useLocation } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { tr as trLocale, enUS } from "date-fns/locale";
import { MessageCircle, Hash, Clock, Wifi } from "lucide-react";
import { useGetConversations, getGetConversationsQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import { GlassCard } from "@/components/ui/GlassCard";

export default function MessagesTab() {
  const [, setLocation] = useLocation();
  const { session } = useAuth();
  const { t, language } = useI18n();
  const locale = language === "tr" ? trLocale : enUS;

  const convParams = { strangerId: session?.strangerId || "" };
  const { data: conversations, isLoading, error } = useGetConversations(convParams, {
    query: { enabled: !!session?.strangerId, queryKey: getGetConversationsQueryKey(convParams) },
  });

  return (
    <div className="flex flex-col p-4 w-full h-full overflow-y-auto pb-28">
      <div className="flex items-center gap-2 mb-5">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
          style={{ background: "rgba(0,212,255,0.12)", border: "1px solid rgba(0,212,255,0.25)" }}
        >
          <MessageCircle className="w-4 h-4" style={{ color: "#00d4ff" }} />
        </div>
        <h2 className="text-xl font-bold text-foreground">{t("messages.title")}</h2>
      </div>

      {isLoading && (
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-2xl bg-white/[0.04] animate-pulse" />
          ))}
        </div>
      )}

      {error && (
        <div className="text-destructive p-4 bg-destructive/10 border border-destructive/20 rounded-2xl text-sm">
          {t("messages.error")}
        </div>
      )}

      {!isLoading && !error && (!conversations || conversations.length === 0) && (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-16">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
            style={{
              background: "radial-gradient(circle, rgba(0,212,255,0.08), transparent)",
              border: "1px solid rgba(0,212,255,0.15)",
            }}
          >
            <Wifi className="w-8 h-8" style={{ color: "#00d4ff", opacity: 0.5 }} />
          </div>
          <h3 className="text-lg font-semibold mb-2 text-foreground">{t("messages.emptyTitle")}</h3>
          <p className="text-muted-foreground text-sm">{t("messages.emptySubtitle")}</p>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {conversations?.map((conv) => (
          <GlassCard
            key={conv.roomId}
            onClick={() => setLocation(`/chat/${conv.roomId}`)}
            className="p-4 cursor-pointer group relative overflow-hidden"
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.07)",
            }}
            whileHover={{ scale: 1.01 }}
          >
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-300 rounded-2xl"
              style={{ background: "linear-gradient(135deg, rgba(0,212,255,0.06) 0%, transparent 60%)" }}
            />

            <div className="flex justify-between items-start mb-2 relative z-10">
              <div className="flex items-center gap-1.5 font-semibold text-sm truncate" style={{ color: "#00d4ff" }}>
                <Hash className="w-3.5 h-3.5 opacity-70 shrink-0" />
                <span className="truncate">{conv.matchedWith}</span>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-muted-foreground shrink-0 ml-2">
                <Clock className="w-3 h-3" />
                {formatDistanceToNow(new Date(conv.startedAt), { addSuffix: true, locale })}
              </div>
            </div>

            <p className="text-sm text-foreground/70 line-clamp-1 relative z-10">
              {conv.lastMessage || t("messages.noMessages")}
            </p>

            <div className="mt-3 flex items-center gap-2 relative z-10">
              <span className="text-[11px] text-muted-foreground bg-white/5 border border-white/[0.08] px-2 py-1 rounded-md">
                {conv.messageCount} {t("messages.exchanges")}
              </span>
              {conv.endedAt ? (
                <span className="text-[11px] text-destructive/80 bg-destructive/10 border border-destructive/20 px-2 py-1 rounded-md">
                  {t("messages.ended")}
                </span>
              ) : (
                <span className="text-[11px] px-2 py-1 rounded-md"
                  style={{ color: "#00d4ff", background: "rgba(0,212,255,0.08)", border: "1px solid rgba(0,212,255,0.2)" }}>
                  {t("messages.live")}
                </span>
              )}
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

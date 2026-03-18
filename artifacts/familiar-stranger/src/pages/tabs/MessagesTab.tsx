import React from "react";
import { useLocation } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { MessageCircle, Hash, Clock } from "lucide-react";
import { useGetConversations } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { GlassCard } from "@/components/ui/GlassCard";

export default function MessagesTab() {
  const [, setLocation] = useLocation();
  const { session } = useAuth();
  
  const { data: conversations, isLoading, error } = useGetConversations(
    { strangerId: session?.strangerId || "" },
    { query: { enabled: !!session?.strangerId } }
  );

  return (
    <div className="flex-1 flex flex-col p-4 w-full max-w-md mx-auto h-full overflow-y-auto pb-24">
      <h2 className="text-3xl font-display font-bold mb-6 text-foreground">Memory Logs</h2>

      {isLoading && (
        <div className="flex flex-col space-y-4">
          {[1, 2, 3].map((i) => (
            <GlassCard key={i} className="h-24 animate-pulse bg-white/5 border-none" />
          ))}
        </div>
      )}

      {error && (
        <div className="text-destructive p-4 bg-destructive/10 rounded-xl text-sm">
          Failed to load conversations. The signals are weak.
        </div>
      )}

      {!isLoading && !error && conversations?.length === 0 && (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
          <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6">
            <MessageCircle className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-medium mb-2">No active traces</h3>
          <p className="text-muted-foreground text-sm">
            Head to the Discover tab to connect with someone new.
          </p>
        </div>
      )}

      <div className="flex flex-col space-y-3">
        {conversations?.map((conv) => (
          <GlassCard 
            key={conv.roomId}
            onClick={() => setLocation(`/chat/${conv.roomId}`)}
            className="p-4 cursor-pointer hover:bg-white/10 transition-colors group relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
            <div className="flex justify-between items-start mb-2">
              <div className="flex items-center text-primary font-medium">
                <Hash className="w-4 h-4 mr-1 opacity-70" />
                {conv.matchedWith}
              </div>
              <div className="flex items-center text-xs text-muted-foreground">
                <Clock className="w-3 h-3 mr-1" />
                {formatDistanceToNow(new Date(conv.startedAt), { addSuffix: true })}
              </div>
            </div>
            
            <p className="text-sm text-foreground/80 line-clamp-1">
              {conv.lastMessage || "No messages sent"}
            </p>
            
            <div className="mt-3 flex items-center text-xs text-muted-foreground">
              <span className="bg-white/5 px-2 py-1 rounded-md">
                {conv.messageCount} exchanges
              </span>
              {conv.endedAt && (
                <span className="ml-2 text-destructive/80 bg-destructive/10 px-2 py-1 rounded-md">
                  Ended
                </span>
              )}
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

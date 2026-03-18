import React, { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { ArrowLeft, Send, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { 
  useGetMessages, 
  useSendMessage, 
  useEndConversation 
} from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { NeonButton } from "@/components/ui/NeonButton";

export default function ChatRoom() {
  const [, params] = useRoute("/chat/:roomId");
  const roomId = params?.roomId;
  const [, setLocation] = useLocation();
  const { session } = useAuth();
  
  const [content, setContent] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Poll for messages every 2 seconds
  const { data: messages, isLoading, refetch } = useGetMessages(roomId || "", {
    query: {
      enabled: !!roomId,
      refetchInterval: 2000,
    }
  });

  const sendMessageMutation = useSendMessage({
    mutation: {
      onSuccess: () => {
        setContent("");
        refetch();
      }
    }
  });

  const endChatMutation = useEndConversation({
    mutation: {
      onSuccess: () => {
        setLocation("/app");
      }
    }
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!roomId || !session) return null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || sendMessageMutation.isPending) return;
    
    sendMessageMutation.mutate({
      roomId,
      data: {
        strangerId: session.strangerId,
        content: content.trim()
      }
    });
  };

  const handleEndChat = () => {
    if (window.confirm("End this conversation permanently?")) {
      endChatMutation.mutate({
        roomId,
        data: { strangerId: session.strangerId }
      });
    }
  };

  // Find the other stranger's name from messages if available
  const theirMessage = messages?.find(m => m.strangerId !== session.strangerId);
  const matchedName = theirMessage?.strangerName || "Unknown Stranger";

  return (
    <div className="flex flex-col min-h-screen max-h-screen bg-background relative max-w-md mx-auto border-x border-white/5">
      {/* Header */}
      <header className="flex-none h-16 px-4 flex items-center justify-between border-b border-white/10 bg-card/80 backdrop-blur-xl z-20 sticky top-0">
        <button 
          onClick={() => setLocation("/app")}
          className="p-2 rounded-full hover:bg-white/10 text-muted-foreground hover:text-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        
        <div className="flex flex-col items-center">
          <span className="font-bold text-foreground font-display text-lg">
            {matchedName}
          </span>
          <span className="text-[10px] text-primary bg-primary/10 px-2 rounded-sm border border-primary/20">
            Encrypted Line
          </span>
        </div>

        <button 
          onClick={handleEndChat}
          className="p-2 rounded-full text-destructive hover:bg-destructive/10 transition-colors"
          title="End Chat"
        >
          <AlertTriangle className="w-5 h-5" />
        </button>
      </header>

      {/* Messages Area */}
      <main className="flex-1 overflow-y-auto p-4 space-y-4 relative z-10 scroll-smooth">
        {isLoading && !messages && (
          <div className="flex justify-center py-10">
            <div className="animate-pulse flex space-x-2">
              <div className="w-2 h-2 bg-primary rounded-full"></div>
              <div className="w-2 h-2 bg-primary rounded-full animation-delay-200"></div>
              <div className="w-2 h-2 bg-primary rounded-full animation-delay-400"></div>
            </div>
          </div>
        )}

        {messages?.map((msg, idx) => {
          const isMe = msg.strangerId === session.strangerId;
          const showName = !isMe && (idx === 0 || messages[idx - 1].strangerId !== msg.strangerId);
          
          return (
            <motion.div 
              key={msg.id}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className={cn("flex flex-col w-full", isMe ? "items-end" : "items-start")}
            >
              {showName && (
                <span className="text-xs text-muted-foreground ml-1 mb-1 font-mono">
                  {msg.strangerName}
                </span>
              )}
              <div 
                className={cn(
                  "max-w-[80%] px-4 py-2 text-sm md:text-base backdrop-blur-md shadow-sm",
                  isMe 
                    ? "bg-primary/20 text-primary-foreground border border-primary/40 rounded-2xl rounded-br-none shadow-[0_2px_10px_rgba(0,212,255,0.15)]" 
                    : "bg-card text-foreground border border-white/10 rounded-2xl rounded-bl-none"
                )}
              >
                {msg.content}
              </div>
              <span className="text-[10px] text-muted-foreground/50 mt-1 px-1">
                {formatDistanceToNow(new Date(msg.createdAt))} ago
              </span>
            </motion.div>
          );
        })}
        <div ref={messagesEndRef} className="h-2" />
      </main>

      {/* Input Area */}
      <footer className="flex-none p-4 bg-background/80 backdrop-blur-xl border-t border-white/10 z-20 sticky bottom-0">
        <form 
          onSubmit={handleSend}
          className="flex items-center space-x-2 bg-card border border-white/10 rounded-full p-1 pl-4 focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary transition-all"
        >
          <input 
            type="text" 
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Transmit signal..."
            className="flex-1 bg-transparent border-none text-foreground text-sm focus:outline-none placeholder:text-muted-foreground"
            autoComplete="off"
          />
          <NeonButton 
            type="submit" 
            size="sm" 
            className="rounded-full w-10 h-10 p-0 flex items-center justify-center shrink-0"
            disabled={!content.trim() || sendMessageMutation.isPending}
          >
            <Send className="w-4 h-4 ml-0.5" />
          </NeonButton>
        </form>
      </footer>
    </div>
  );
}

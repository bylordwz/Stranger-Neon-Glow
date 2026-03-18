import React from "react";
import { User, LogOut, Shield, Activity } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { GlassCard } from "@/components/ui/GlassCard";
import { NeonButton } from "@/components/ui/NeonButton";
import { useGetConversations } from "@workspace/api-client-react";

export default function ProfileTab() {
  const { session, logout } = useAuth();
  
  const { data: conversations } = useGetConversations(
    { strangerId: session?.strangerId || "" },
    { query: { enabled: !!session?.strangerId } }
  );

  const totalConversations = conversations?.length || 0;
  const totalMessages = conversations?.reduce((acc, curr) => acc + curr.messageCount, 0) || 0;

  return (
    <div className="flex-1 flex flex-col p-4 w-full max-w-md mx-auto h-full overflow-y-auto pb-24">
      <div className="flex flex-col items-center mt-8 mb-10">
        <div className="w-24 h-24 rounded-full border-2 border-primary p-1 mb-4 relative group">
          <div className="absolute inset-0 bg-primary rounded-full blur-[10px] opacity-20 group-hover:opacity-40 transition-opacity" />
          <div className="w-full h-full rounded-full bg-card flex items-center justify-center overflow-hidden">
            <User className="w-10 h-10 text-primary" />
          </div>
        </div>
        <h2 className="text-2xl font-display font-bold text-foreground">
          {session?.strangerName}
        </h2>
        <div className="flex items-center text-xs text-primary mt-2 px-3 py-1 bg-primary/10 rounded-full border border-primary/20">
          <Shield className="w-3 h-3 mr-1" />
          Anonymous Session Active
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-8">
        <GlassCard className="p-4 flex flex-col items-center justify-center text-center">
          <Activity className="w-6 h-6 text-accent mb-2 opacity-80" />
          <span className="text-2xl font-bold">{totalConversations}</span>
          <span className="text-xs text-muted-foreground uppercase tracking-wider">Connections</span>
        </GlassCard>
        
        <GlassCard className="p-4 flex flex-col items-center justify-center text-center">
          <MessageCircle className="w-6 h-6 text-primary mb-2 opacity-80" />
          <span className="text-2xl font-bold">{totalMessages}</span>
          <span className="text-xs text-muted-foreground uppercase tracking-wider">Exchanges</span>
        </GlassCard>
      </div>

      <div className="space-y-4 mt-auto">
        <GlassCard className="p-4">
          <h3 className="text-sm font-bold text-foreground mb-2">About Familiar Stranger</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Familiar Stranger connects you with random individuals in the void. No accounts, no tracing. Once a chat ends, it becomes a read-only memory log.
          </p>
        </GlassCard>

        <NeonButton 
          variant="danger" 
          className="w-full"
          onClick={() => {
            if (window.confirm("Are you sure? This will wipe your current identity and memories.")) {
              logout();
            }
          }}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Wipe Identity
        </NeonButton>
      </div>
    </div>
  );
}

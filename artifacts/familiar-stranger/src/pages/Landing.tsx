import React from "react";
import { useLocation } from "wouter";
import { useCreateSession } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { NeonButton } from "@/components/ui/NeonButton";
import { motion } from "framer-motion";

export default function Landing() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  
  const createSessionMutation = useCreateSession({
    mutation: {
      onSuccess: (data) => {
        login({ strangerId: data.strangerId, strangerName: data.strangerName });
        setLocation("/app");
      },
      onError: (error) => {
        console.error("Failed to enter", error);
      }
    }
  });

  const handleEnter = () => {
    createSessionMutation.mutate({ data: {} });
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center bg-background overflow-hidden">
      {/* Background blobs for depth */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/20 rounded-full blur-[120px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="z-10 flex flex-col items-center text-center px-6 max-w-md w-full"
      >
        <div className="mb-8 relative">
          <img 
            src={`${import.meta.env.BASE_URL}logo.png`} 
            alt="Familiar Stranger Logo" 
            className="w-48 h-48 object-contain animate-neon-breathe"
          />
        </div>

        <h1 className="text-4xl md:text-5xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-500 drop-shadow-[0_0_10px_rgba(0,212,255,0.4)] mb-4">
          Familiar Stranger
        </h1>
        
        <p className="text-muted-foreground text-lg mb-12">
          Meet a stranger. Make a memory.
        </p>

        <NeonButton 
          size="lg" 
          className="w-full sm:w-auto"
          onClick={handleEnter}
          isLoading={createSessionMutation.isPending}
        >
          Enter as Stranger
        </NeonButton>
      </motion.div>
    </div>
  );
}

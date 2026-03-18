import React from "react";
import { cn } from "@/lib/utils";
import { motion, HTMLMotionProps } from "framer-motion";

export function GlassCard({ className, children, ...props }: HTMLMotionProps<"div">) {
  return (
    <motion.div
      className={cn(
        "bg-card/40 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg",
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}

import React, { createContext, useContext, useState, useEffect } from "react";
import { useLocation } from "wouter";

interface Session {
  strangerId: string;
  strangerName: string;
}

interface AuthContextType {
  session: Session | null;
  login: (session: Session) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [, setLocation] = useLocation();

  useEffect(() => {
    try {
      const stored = localStorage.getItem("familiar_stranger_session");
      if (stored) {
        setSession(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to parse session", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = (newSession: Session) => {
    localStorage.setItem("familiar_stranger_session", JSON.stringify(newSession));
    setSession(newSession);
  };

  const logout = () => {
    localStorage.removeItem("familiar_stranger_session");
    setSession(null);
    setLocation("/");
  };

  return (
    <AuthContext.Provider value={{ session, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import { useCreateSession } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import { NeonButton } from "@/components/ui/NeonButton";
import translations, { Lang } from "@/i18n/translations";

const ONBOARDED_KEY = "familiar_stranger_onboarded";

type Step = "language" | "terms";

export default function Landing() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { language, setLanguage, t } = useI18n();
  const [step, setStep] = useState<Step>("language");
  const [selectedLang, setSelectedLang] = useState<Lang>(language);
  const [scrolledToBottom, setScrolledToBottom] = useState(false);
  const tosRef = useRef<HTMLDivElement>(null);
  const createSessionMutation = useCreateSession();

  useEffect(() => {
    const alreadyOnboarded = localStorage.getItem(ONBOARDED_KEY);
    const stored = localStorage.getItem("familiar_stranger_session");
    if (alreadyOnboarded && stored) {
      setLocation("/app");
    } else if (alreadyOnboarded) {
      setStep("terms");
    }
  }, []);

  const handleSelectLang = (lang: Lang) => {
    setSelectedLang(lang);
    setLanguage(lang);
  };

  const handleContinueToTerms = () => {
    setLanguage(selectedLang);
    setStep("terms");
  };

  const handleTosScroll = () => {
    const el = tosRef.current;
    if (!el) return;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 40;
    if (atBottom) setScrolledToBottom(true);
  };

  const handleAccept = () => {
    const stored = localStorage.getItem("familiar_stranger_session");
    const existingId = stored ? JSON.parse(stored).strangerId : undefined;
    createSessionMutation.mutate(
      { data: { existingStrangerId: existingId, language: selectedLang } },
      {
        onSuccess: (data) => {
          localStorage.setItem(ONBOARDED_KEY, "1");
          login({ strangerId: data.strangerId, strangerName: data.strangerName });
          setLocation("/app");
        },
      }
    );
  };

  const tosText = translations[selectedLang]["onboarding.tos"] as string;

  return (
    <div className="flex flex-col h-full w-full bg-background overflow-hidden relative">
      {/* Ambient glows */}
      <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[60%] bg-primary/6 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[50%] bg-accent/6 rounded-full blur-[120px] pointer-events-none" />

      {/* Logo header */}
      <div className="flex-none flex flex-col items-center pt-12 pb-6 z-10">
        <img
          src={`${import.meta.env.BASE_URL}logo.png`}
          alt="Familiar Stranger"
          className="w-20 h-20 object-contain animate-neon-breathe"
        />
        <p className="mt-3 text-sm font-mono text-muted-foreground tracking-widest uppercase">
          {selectedLang === "tr" ? "Tanıdık Yabancı" : "Familiar Stranger"}
        </p>
      </div>

      {/* Step content */}
      <div className="flex-1 overflow-hidden relative z-10">
        <AnimatePresence mode="wait">
          {step === "language" ? (
            <motion.div
              key="language"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.25 }}
              className="absolute inset-0 flex flex-col items-center justify-center px-6"
            >
              <h1 className="text-2xl font-bold text-foreground text-center mb-2">
                {translations[selectedLang]["onboarding.selectLang"]}
              </h1>
              <p className="text-sm text-muted-foreground text-center mb-10 max-w-xs leading-relaxed">
                {translations[selectedLang]["onboarding.selectLangSub"]}
              </p>

              {/* Language options */}
              <div className="flex flex-col gap-4 w-full max-w-xs">
                {(["tr", "en"] as Lang[]).map((lang) => (
                  <button
                    key={lang}
                    onClick={() => handleSelectLang(lang)}
                    className="relative flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-200 text-left"
                    style={{
                      background:
                        selectedLang === lang
                          ? lang === "tr"
                            ? "rgba(255,107,53,0.12)"
                            : "rgba(0,212,255,0.12)"
                          : "rgba(255,255,255,0.04)",
                      border:
                        selectedLang === lang
                          ? `1.5px solid ${lang === "tr" ? "rgba(255,107,53,0.5)" : "rgba(0,212,255,0.5)"}`
                          : "1.5px solid rgba(255,255,255,0.08)",
                      boxShadow:
                        selectedLang === lang
                          ? `0 0 20px ${lang === "tr" ? "rgba(255,107,53,0.15)" : "rgba(0,212,255,0.15)"}`
                          : "none",
                    }}
                  >
                    <span className="text-3xl">{lang === "tr" ? "🇹🇷" : "🇬🇧"}</span>
                    <div className="flex-1">
                      <p className="font-semibold text-foreground">
                        {lang === "tr" ? "Türkçe" : "English"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {lang === "tr" ? "Türkçe takma ad" : "English alias"}
                      </p>
                    </div>
                    {selectedLang === lang && (
                      <div
                        className="w-6 h-6 rounded-full flex items-center justify-center"
                        style={{
                          background: lang === "tr" ? "rgba(255,107,53,0.3)" : "rgba(0,212,255,0.3)",
                          border: `1px solid ${lang === "tr" ? "#ff6b35" : "#00d4ff"}`,
                        }}
                      >
                        <Check
                          className="w-3.5 h-3.5"
                          style={{ color: lang === "tr" ? "#ff6b35" : "#00d4ff" }}
                        />
                      </div>
                    )}
                  </button>
                ))}
              </div>

              <div className="mt-8 w-full max-w-xs">
                <NeonButton
                  className="w-full rounded-2xl"
                  size="lg"
                  onClick={handleContinueToTerms}
                  variant={selectedLang === "tr" ? "accent" : "primary"}
                >
                  {translations[selectedLang]["onboarding.continue"]}
                </NeonButton>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="terms"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.25 }}
              className="absolute inset-0 flex flex-col px-4"
            >
              <h2 className="flex-none text-lg font-bold text-foreground text-center py-3">
                {translations[selectedLang]["onboarding.termsTitle"]}
              </h2>

              {/* Scrollable TOS */}
              <div
                ref={tosRef}
                onScroll={handleTosScroll}
                className="flex-1 overflow-y-auto rounded-2xl px-4 py-4 mb-3 text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap"
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}
              >
                {tosText}
                <div className="h-6" />
              </div>

              {/* Scroll hint */}
              {!scrolledToBottom && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex-none flex items-center justify-center gap-1 mb-1 text-xs text-muted-foreground/60"
                >
                  <ChevronDown className="w-3.5 h-3.5 animate-bounce" />
                  {translations[selectedLang]["onboarding.scrollHint"]}
                </motion.div>
              )}

              {/* Accept button */}
              <div className="flex-none pb-6">
                <NeonButton
                  className="w-full rounded-2xl"
                  size="lg"
                  variant={selectedLang === "tr" ? "accent" : "primary"}
                  disabled={!scrolledToBottom || createSessionMutation.isPending}
                  isLoading={createSessionMutation.isPending}
                  onClick={handleAccept}
                >
                  {createSessionMutation.isPending
                    ? translations[selectedLang]["onboarding.accepting"]
                    : translations[selectedLang]["onboarding.accept"]}
                </NeonButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

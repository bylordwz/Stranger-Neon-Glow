import React, { createContext, useContext, useState, useCallback } from "react";
import { getTranslation } from "@/i18n/translations";

const LANG_KEY = "familiar_stranger_lang";

function detectLang(): string {
  const stored = localStorage.getItem(LANG_KEY);
  if (stored) return stored;
  const browser = navigator.language.split("-")[0].toLowerCase();
  return browser || "en";
}

interface I18nContextType {
  language: string;
  setLanguage: (lang: string) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLangState] = useState<string>(detectLang);

  const setLanguage = useCallback((lang: string) => {
    localStorage.setItem(LANG_KEY, lang);
    setLangState(lang);
  }, []);

  const t = useCallback(
    (key: string): string => getTranslation(language, key),
    [language]
  );

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}

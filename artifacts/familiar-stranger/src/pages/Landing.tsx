import React, { useState, useEffect, useRef, useMemo } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronDown, Search } from "lucide-react";
import { useCreateSession } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import { NeonButton } from "@/components/ui/NeonButton";
import translations, { Lang } from "@/i18n/translations";

const ONBOARDED_KEY = "familiar_stranger_onboarded";
const ALIAS_LANG_KEY = "familiar_stranger_alias_lang";

type Step = "language" | "terms";

interface Country {
  code: string;
  flag: string;
  name: string;
  country: string;
}

const COUNTRIES: Country[] = [
  // Türkiye
  { code: "tr", flag: "🇹🇷", name: "Türkçe", country: "Türkiye" },
  { code: "az", flag: "🇦🇿", name: "Azərbaycan", country: "Azərbaycan" },
  // English speaking
  { code: "en", flag: "🇺🇸", name: "English", country: "United States" },
  { code: "en", flag: "🇬🇧", name: "English", country: "United Kingdom" },
  { code: "en", flag: "🇦🇺", name: "English", country: "Australia" },
  { code: "en", flag: "🇨🇦", name: "English", country: "Canada" },
  { code: "en", flag: "🇳🇿", name: "English", country: "New Zealand" },
  { code: "en", flag: "🇮🇪", name: "English", country: "Ireland" },
  { code: "en", flag: "🇸🇬", name: "English", country: "Singapore" },
  { code: "en", flag: "🇵🇭", name: "English", country: "Philippines" },
  { code: "en", flag: "🇳🇬", name: "English", country: "Nigeria" },
  // Germanic
  { code: "de", flag: "🇩🇪", name: "Deutsch", country: "Deutschland" },
  { code: "de", flag: "🇦🇹", name: "Deutsch", country: "Österreich" },
  { code: "de", flag: "🇨🇭", name: "Deutsch", country: "Schweiz (DE)" },
  { code: "nl", flag: "🇳🇱", name: "Nederlands", country: "Nederland" },
  { code: "nl", flag: "🇧🇪", name: "Nederlands", country: "België" },
  // Romance
  { code: "fr", flag: "🇫🇷", name: "Français", country: "France" },
  { code: "fr", flag: "🇧🇪", name: "Français", country: "Belgique" },
  { code: "fr", flag: "🇨🇭", name: "Français", country: "Suisse (FR)" },
  { code: "fr", flag: "🇨🇦", name: "Français", country: "Québec" },
  { code: "fr", flag: "🇲🇦", name: "Français", country: "Maroc" },
  { code: "fr", flag: "🇩🇿", name: "Français", country: "Algérie" },
  { code: "fr", flag: "🇸🇳", name: "Français", country: "Sénégal" },
  { code: "es", flag: "🇪🇸", name: "Español", country: "España" },
  { code: "es", flag: "🇲🇽", name: "Español", country: "México" },
  { code: "es", flag: "🇦🇷", name: "Español", country: "Argentina" },
  { code: "es", flag: "🇨🇴", name: "Español", country: "Colombia" },
  { code: "es", flag: "🇨🇱", name: "Español", country: "Chile" },
  { code: "es", flag: "🇻🇪", name: "Español", country: "Venezuela" },
  { code: "es", flag: "🇵🇪", name: "Español", country: "Perú" },
  { code: "es", flag: "🇪🇨", name: "Español", country: "Ecuador" },
  { code: "es", flag: "🇧🇴", name: "Español", country: "Bolivia" },
  { code: "es", flag: "🇵🇾", name: "Español", country: "Paraguay" },
  { code: "es", flag: "🇺🇾", name: "Español", country: "Uruguay" },
  { code: "es", flag: "🇨🇺", name: "Español", country: "Cuba" },
  { code: "es", flag: "🇩🇴", name: "Español", country: "Rep. Dominicana" },
  { code: "es", flag: "🇬🇹", name: "Español", country: "Guatemala" },
  { code: "it", flag: "🇮🇹", name: "Italiano", country: "Italia" },
  { code: "it", flag: "🇨🇭", name: "Italiano", country: "Svizzera (IT)" },
  { code: "pt", flag: "🇧🇷", name: "Português", country: "Brasil" },
  { code: "pt", flag: "🇵🇹", name: "Português", country: "Portugal" },
  { code: "pt", flag: "🇦🇴", name: "Português", country: "Angola" },
  { code: "ro", flag: "🇷🇴", name: "Română", country: "România" },
  // Slavic
  { code: "ru", flag: "🇷🇺", name: "Русский", country: "Россия" },
  { code: "uk", flag: "🇺🇦", name: "Українська", country: "Україна" },
  { code: "pl", flag: "🇵🇱", name: "Polski", country: "Polska" },
  { code: "cs", flag: "🇨🇿", name: "Čeština", country: "Česká republika" },
  { code: "sk", flag: "🇸🇰", name: "Slovenčina", country: "Slovensko" },
  { code: "bg", flag: "🇧🇬", name: "Български", country: "България" },
  { code: "hr", flag: "🇭🇷", name: "Hrvatski", country: "Hrvatska" },
  { code: "sr", flag: "🇷🇸", name: "Српски", country: "Srbija" },
  { code: "sl", flag: "🇸🇮", name: "Slovenščina", country: "Slovenija" },
  { code: "bs", flag: "🇧🇦", name: "Bosanski", country: "Bosna" },
  { code: "mk", flag: "🇲🇰", name: "Македонски", country: "Македонија" },
  // Nordic
  { code: "sv", flag: "🇸🇪", name: "Svenska", country: "Sverige" },
  { code: "no", flag: "🇳🇴", name: "Norsk", country: "Norge" },
  { code: "da", flag: "🇩🇰", name: "Dansk", country: "Danmark" },
  { code: "fi", flag: "🇫🇮", name: "Suomi", country: "Suomi" },
  { code: "is", flag: "🇮🇸", name: "Íslenska", country: "Ísland" },
  // Baltic & Caucasian
  { code: "lt", flag: "🇱🇹", name: "Lietuvių", country: "Lietuva" },
  { code: "lv", flag: "🇱🇻", name: "Latviešu", country: "Latvija" },
  { code: "et", flag: "🇪🇪", name: "Eesti", country: "Eesti" },
  { code: "ka", flag: "🇬🇪", name: "ქართული", country: "საქართველო" },
  { code: "hy", flag: "🇦🇲", name: "Հայերեն", country: "Հայաստան" },
  // Southern European
  { code: "el", flag: "🇬🇷", name: "Ελληνικά", country: "Ελλάδα" },
  { code: "hu", flag: "🇭🇺", name: "Magyar", country: "Magyarország" },
  { code: "sq", flag: "🇦🇱", name: "Shqip", country: "Shqipëri" },
  { code: "mt", flag: "🇲🇹", name: "Malti", country: "Malta" },
  // Celtic / Iberian regional
  { code: "cy", flag: "🏴󠁧󠁢󠁷󠁬󠁳󠁿", name: "Cymraeg", country: "Wales" },
  { code: "ga", flag: "🇮🇪", name: "Gaeilge", country: "Éire" },
  { code: "ca", flag: "🏳️", name: "Català", country: "Catalunya" },
  { code: "eu", flag: "🏳️", name: "Euskara", country: "Euskal Herria" },
  // East Asian
  { code: "ja", flag: "🇯🇵", name: "日本語", country: "日本" },
  { code: "ko", flag: "🇰🇷", name: "한국어", country: "한국" },
  { code: "zh", flag: "🇨🇳", name: "中文", country: "中国" },
  { code: "zh", flag: "🇹🇼", name: "中文", country: "台灣" },
  { code: "zh", flag: "🇭🇰", name: "中文", country: "香港" },
  { code: "mn", flag: "🇲🇳", name: "Монгол", country: "Монгол" },
  // Southeast Asian
  { code: "id", flag: "🇮🇩", name: "Indonesia", country: "Indonesia" },
  { code: "ms", flag: "🇲🇾", name: "Melayu", country: "Malaysia" },
  { code: "th", flag: "🇹🇭", name: "ภาษาไทย", country: "ประเทศไทย" },
  { code: "vi", flag: "🇻🇳", name: "Tiếng Việt", country: "Việt Nam" },
  { code: "my", flag: "🇲🇲", name: "မြန်မာ", country: "Myanmar" },
  { code: "km", flag: "🇰🇭", name: "ខ្មែរ", country: "កម្ពុជា" },
  { code: "lo", flag: "🇱🇦", name: "ລາວ", country: "ລາວ" },
  { code: "tl", flag: "🇵🇭", name: "Filipino", country: "Pilipinas" },
  // South Asian
  { code: "hi", flag: "🇮🇳", name: "हिंदी", country: "Bhārat" },
  { code: "bn", flag: "🇧🇩", name: "বাংলা", country: "বাংলাদেশ" },
  { code: "ur", flag: "🇵🇰", name: "اردو", country: "پاکستان" },
  { code: "ne", flag: "🇳🇵", name: "नेपाली", country: "नेपाल" },
  { code: "si", flag: "🇱🇰", name: "සිංහල", country: "ශ්‍රී ලංකා" },
  // Middle Eastern
  { code: "ar", flag: "🇸🇦", name: "العربية", country: "السعودية" },
  { code: "ar", flag: "🇦🇪", name: "العربية", country: "الإمارات" },
  { code: "ar", flag: "🇪🇬", name: "العربية", country: "مصر" },
  { code: "ar", flag: "🇮🇶", name: "العربية", country: "العراق" },
  { code: "ar", flag: "🇯🇴", name: "العربية", country: "الأردن" },
  { code: "ar", flag: "🇱🇧", name: "العربية", country: "لبنان" },
  { code: "ar", flag: "🇸🇾", name: "العربية", country: "سوريا" },
  { code: "ar", flag: "🇱🇾", name: "العربية", country: "ليبيا" },
  { code: "ar", flag: "🇹🇳", name: "العربية", country: "تونس" },
  { code: "ar", flag: "🇾🇪", name: "العربية", country: "اليمن" },
  { code: "ar", flag: "🇸🇩", name: "العربية", country: "السودان" },
  { code: "fa", flag: "🇮🇷", name: "فارسی", country: "ایران" },
  { code: "he", flag: "🇮🇱", name: "עברית", country: "ישראל" },
  // Central Asian
  { code: "kk", flag: "🇰🇿", name: "Қазақша", country: "Қазақстан" },
  { code: "uz", flag: "🇺🇿", name: "O'zbek", country: "O'zbekiston" },
  { code: "tk", flag: "🇹🇲", name: "Türkmen", country: "Türkmenistan" },
  { code: "ky", flag: "🇰🇬", name: "Кыргызча", country: "Кыргызстан" },
  { code: "tg", flag: "🇹🇯", name: "Тоҷикӣ", country: "Тоҷикистон" },
  // African
  { code: "sw", flag: "🇰🇪", name: "Kiswahili", country: "Kenya" },
  { code: "sw", flag: "🇹🇿", name: "Kiswahili", country: "Tanzania" },
  { code: "am", flag: "🇪🇹", name: "አማርኛ", country: "ኢትዮጵያ" },
  { code: "af", flag: "🇿🇦", name: "Afrikaans", country: "South Africa" },
  { code: "yo", flag: "🇳🇬", name: "Yorùbá", country: "Nigeria (YO)" },
  { code: "ha", flag: "🇳🇬", name: "Hausa", country: "Nigeria (HA)" },
  { code: "so", flag: "🇸🇴", name: "Soomaali", country: "Somalia" },
  { code: "zu", flag: "🇿🇦", name: "isiZulu", country: "South Africa (ZU)" },
];

function detectAliasLang(): string {
  const stored = localStorage.getItem(ALIAS_LANG_KEY);
  if (stored) return stored;
  const browserLang = navigator.language.toLowerCase();
  const code = browserLang.split("-")[0];
  const match = COUNTRIES.find((c) => c.code === code);
  return match ? code : "en";
}

export default function Landing() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { language, setLanguage, t } = useI18n();
  const [step, setStep] = useState<Step>("language");
  const [aliasLang, setAliasLang] = useState<string>(detectAliasLang);
  const [query, setQuery] = useState("");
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

  const selectedCountry = useMemo(() => COUNTRIES.find((c) => c.code === aliasLang) ?? COUNTRIES[0], [aliasLang]);

  const filteredCountries = useMemo(() => {
    if (!query.trim()) return COUNTRIES;
    const q = query.toLowerCase();
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [query]);

  const handleSelectAlias = (code: string) => {
    setAliasLang(code);
    localStorage.setItem(ALIAS_LANG_KEY, code);
    // Mirror UI language for TR/EN
    if (code === "tr") setLanguage("tr");
    else setLanguage("en");
  };

  const handleContinueToTerms = () => {
    setStep("terms");
    setScrolledToBottom(false);
  };

  const handleTosScroll = () => {
    const el = tosRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40) setScrolledToBottom(true);
  };

  const handleAccept = () => {
    const stored = localStorage.getItem("familiar_stranger_session");
    const existingId = stored ? JSON.parse(stored).strangerId : undefined;
    createSessionMutation.mutate(
      { data: { existingStrangerId: existingId, language: aliasLang } },
      {
        onSuccess: (data) => {
          localStorage.setItem(ONBOARDED_KEY, "1");
          login({ strangerId: data.strangerId, strangerName: data.strangerName });
          setLocation("/app");
        },
      }
    );
  };

  const tosText = translations[language]["onboarding.tos"] as string;

  return (
    <div className="flex flex-col h-full w-full bg-background overflow-hidden relative">
      <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[60%] bg-primary/6 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[50%] bg-accent/6 rounded-full blur-[120px] pointer-events-none" />

      {/* Logo */}
      <div className="flex-none flex flex-col items-center pt-10 pb-4 z-10">
        <img
          src={`${import.meta.env.BASE_URL}logo.png`}
          alt="Familiar Stranger"
          className="w-16 h-16 object-contain animate-neon-breathe"
        />
        <p className="mt-2 text-xs font-mono text-muted-foreground tracking-widest uppercase">
          {language === "tr" ? "Tanıdık Yabancı" : "Familiar Stranger"}
        </p>
      </div>

      <div className="flex-1 overflow-hidden relative z-10">
        <AnimatePresence mode="wait">
          {step === "language" ? (
            <motion.div
              key="language"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.22 }}
              className="absolute inset-0 flex flex-col px-4"
            >
              <h1 className="text-xl font-bold text-foreground text-center mb-1">
                {t("onboarding.selectLang")}
              </h1>
              <p className="text-xs text-muted-foreground text-center mb-3 px-4">
                {t("onboarding.selectLangSub")}
              </p>

              {/* Selected preview */}
              <div
                className="mx-auto mb-3 flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm"
                style={{ background: "rgba(0,212,255,0.08)", border: "1px solid rgba(0,212,255,0.25)" }}
              >
                <span className="text-2xl">{selectedCountry.flag}</span>
                <div>
                  <span className="font-semibold text-primary">{selectedCountry.name}</span>
                  <span className="text-muted-foreground ml-2 text-xs">— {selectedCountry.country}</span>
                </div>
                <Check className="w-4 h-4 text-primary ml-auto" />
              </div>

              {/* Search */}
              <div className="relative mb-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={language === "tr" ? "Ülke veya dil ara..." : "Search country or language..."}
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary/40"
                />
              </div>

              {/* Scrollable country list */}
              <div className="flex-1 overflow-y-auto rounded-2xl" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
                {filteredCountries.map((c, idx) => {
                  const isSelected = aliasLang === c.code && selectedCountry.country === c.country;
                  return (
                    <button
                      key={`${c.code}-${c.country}-${idx}`}
                      onClick={() => handleSelectAlias(c.code)}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-left transition-all duration-150 border-b border-white/[0.04] last:border-0 hover:bg-white/5"
                      style={
                        aliasLang === c.code
                          ? { background: "rgba(0,212,255,0.07)" }
                          : undefined
                      }
                    >
                      <span className="text-xl shrink-0 w-7 text-center">{c.flag}</span>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-medium text-foreground">{c.country}</span>
                        <span className="text-xs text-muted-foreground ml-2">{c.name}</span>
                      </div>
                      {aliasLang === c.code && (
                        <Check className="w-3.5 h-3.5 shrink-0 text-primary" />
                      )}
                    </button>
                  );
                })}
                {filteredCountries.length === 0 && (
                  <div className="py-8 text-center text-sm text-muted-foreground">
                    {language === "tr" ? "Sonuç bulunamadı" : "No results found"}
                  </div>
                )}
              </div>

              <div className="pt-3 pb-4">
                <NeonButton className="w-full rounded-2xl" size="lg" onClick={handleContinueToTerms}>
                  {t("onboarding.continue")}
                </NeonButton>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="terms"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.22 }}
              className="absolute inset-0 flex flex-col px-4"
            >
              <h2 className="flex-none text-lg font-bold text-foreground text-center py-3">
                {t("onboarding.termsTitle")}
              </h2>

              <div
                ref={tosRef}
                onScroll={handleTosScroll}
                className="flex-1 overflow-y-auto rounded-2xl px-4 py-4 mb-3 text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}
              >
                {tosText}
                <div className="h-6" />
              </div>

              {!scrolledToBottom && (
                <div className="flex-none flex items-center justify-center gap-1 mb-1 text-xs text-muted-foreground/60">
                  <ChevronDown className="w-3.5 h-3.5 animate-bounce" />
                  {t("onboarding.scrollHint")}
                </div>
              )}

              <div className="flex-none pb-5">
                <NeonButton
                  className="w-full rounded-2xl"
                  size="lg"
                  variant={language === "tr" ? "accent" : "primary"}
                  disabled={!scrolledToBottom || createSessionMutation.isPending}
                  isLoading={createSessionMutation.isPending}
                  onClick={handleAccept}
                >
                  {createSessionMutation.isPending
                    ? t("onboarding.accepting")
                    : t("onboarding.accept")}
                </NeonButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

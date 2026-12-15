// src/components/I18nProvider.tsx
"use client";

import {
  createContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
  useMemo,
} from "react";
import translations from "@/lib/i18n/translations.json";
import {
  LangCode,
  loadLangConfig,
  saveLangConfig,
} from "@/lib/i18n";

interface I18nContextType {
  t: (key: string, params?: Record<string, unknown>) => string;
  locale: LangCode;
  setLanguage: (lang: LangCode) => void;
  isLoading: boolean;
}

export const I18nContext = createContext<I18nContextType | null>(null);

const VALID_LANGUAGES: readonly LangCode[] = ["hy", "en", "ru"];

function isLangCode(value: unknown): value is LangCode {
  return (
    typeof value === "string" &&
    VALID_LANGUAGES.includes(value as LangCode)
  );
}

type TranslationDictionary = Record<string, Record<string, string>>;

const translationData = translations as TranslationDictionary;

export function I18nProvider({
  children,
  initialLocale = "hy",
}: {
  children: ReactNode;
  initialLocale?: LangCode;
}) {
  const [locale, setLocale] = useState<LangCode>(initialLocale);
  const [isLoading, setIsLoading] = useState(true);

  // The unified language configuration is authoritative.
  // The old nurlingo_language key is read only as a migration fallback.
  useEffect(() => {
    const syncLocaleFromConfig = () => {
      try {
        const config = loadLangConfig();

        if (config) {
          setLocale(config.interfaceLang ?? config.native);
          return;
        }

        const legacyLocale = localStorage.getItem("nurlingo_language");
        if (isLangCode(legacyLocale)) {
          setLocale(legacyLocale);
        }
      } catch {
        // Keep the supplied initialLocale if browser storage is unavailable.
      } finally {
        setIsLoading(false);
      }
    };

    syncLocaleFromConfig();

    const handleLanguageChange = (event: Event) => {
      const customEvent = event as CustomEvent<{
        interfaceLang?: LangCode;
        native?: LangCode;
      }>;

      const detail = customEvent.detail;
      const nextLocale = detail?.interfaceLang ?? detail?.native;

      if (isLangCode(nextLocale)) {
        setLocale(nextLocale);
      } else {
        syncLocaleFromConfig();
      }
    };

    const handleStorageChange = (event: StorageEvent) => {
      if (
        event.key === "nur_lang_config" ||
        event.key === "nur_language_config" ||
        event.key === "nurlingo_language"
      ) {
        syncLocaleFromConfig();
      }
    };

    window.addEventListener("langchange", handleLanguageChange);
    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("langchange", handleLanguageChange);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, unknown>): string => {
      const dictionary =
        translationData[locale] ?? translationData.hy ?? {};
      let translatedText = dictionary[key] ?? key;

      if (params) {
        Object.entries(params).forEach(([param, value]) => {
          const escapedParam = param.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          translatedText = translatedText.replace(
            new RegExp(`\\{${escapedParam}\\}`, "g"),
            String(value),
          );
        });
      }

      return translatedText;
    },
    [locale],
  );

  // Changing the UI language changes only interfaceLang.
  // Native, learning, explanationLang and translationLang remain unchanged.
  const setLanguage = useCallback((lang: LangCode) => {
    if (!isLangCode(lang)) return;

    setLocale(lang);

    try {
      const currentConfig = loadLangConfig();

      if (currentConfig) {
        saveLangConfig({
          ...currentConfig,
          interfaceLang: lang,
        });
      } else {
        // Compatibility for users who have not completed language onboarding.
        localStorage.setItem("nurlingo_language", lang);
      }
    } catch {
      // The in-memory locale still updates if storage is unavailable.
    }
  }, []);

  const value = useMemo(
    () => ({
      t,
      locale,
      setLanguage,
      isLoading,
    }),
    [t, locale, setLanguage, isLoading],
  );

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
}

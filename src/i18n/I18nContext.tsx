import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MESSAGES, isLanguage, type Language, type Messages } from './messages';

export interface I18nValue {
  lang: Language;
  t: Messages;
  setLanguage: (next: Language) => void;
}

const STORAGE_KEY = 'portfolio-lang';
const I18nContext = createContext<I18nValue | null>(null);

function storedLanguage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isLanguage(stored) ? stored : null;
  } catch {
    return null;
  }
}

function browserLanguage(): Language {
  const preferred = (navigator.languages ?? [navigator.language]).map((code) => code?.split('-')[0]?.toLowerCase());
  return preferred.find(isLanguage) ?? 'en';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>(() => {
    const initial = document.documentElement.lang;
    return isLanguage(initial) ? initial : storedLanguage() ?? browserLanguage();
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = MESSAGES[lang].meta.title;
  }, [lang]);

  useEffect(() => {
    const syncStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setLang(storedLanguage() ?? browserLanguage());
    };
    window.addEventListener('storage', syncStorage);
    return () => window.removeEventListener('storage', syncStorage);
  }, []);

  const value = useMemo<I18nValue>(() => {
    function setLanguage(next: Language) {
      setLang(next);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        return;
      }
    }
    return { lang, t: MESSAGES[lang], setLanguage };
  }, [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used within an I18nProvider');
  return value;
}

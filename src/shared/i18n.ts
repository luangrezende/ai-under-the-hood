export type Lang = "en" | "pt";

const KEY = "ai-under-the-hood:lang";
const listeners = new Set<(lang: Lang) => void>();

function detect(): Lang {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored === "en" || stored === "pt") return stored;
  } catch {
    // Storage can be blocked (private mode); fall back to the browser language.
  }
  return navigator.language.toLowerCase().startsWith("pt") ? "pt" : "en";
}

let current: Lang = detect();

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  if (lang === current) return;
  current = lang;
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    // Not critical: the choice just won't survive a reload.
  }
  document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
  for (const fn of listeners) fn(lang);
}

export function onLangChange(fn: (lang: Lang) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Picks the current language's entry from a { en, pt } pair. */
export function t<T>(pair: Record<Lang, T>): T {
  return pair[current];
}

document.documentElement.lang = current === "pt" ? "pt-BR" : "en";

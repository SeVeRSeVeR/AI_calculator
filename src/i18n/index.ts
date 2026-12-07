import { en } from './en';
import { ru } from './ru';
import { type Dict, type Locale } from './types';

export type { Dict, Locale } from './types';
export { LOCALES, LOCALE_TAG } from './types';
export { ru };

export const dictionaries: Record<Locale, Dict> = { ru, en };

/**
 * Автоопределение языка браузера: любой ru-* → ru, иначе en.
 * В SSR/тестах без window возвращается ru (фолбэк index.html).
 */
export function detectLocale(): Locale {
  if (typeof navigator === 'undefined') return 'ru';
  const candidates = navigator.languages?.length ? navigator.languages : [navigator.language];
  return candidates.some((lang) => lang?.toLowerCase().startsWith('ru')) ? 'ru' : 'en';
}

/** Русская плюрализация (3 формы): 1 → one, 2–4 → few, иначе many. */
export function pluralRu(count: number, one: string, few: string, many: string): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

/** Число с разделителями нужной локали. */
export function formatNum(locale: Locale, value: number, digits = 1): string {
  const tag = locale === 'ru' ? 'ru-RU' : 'en-US';
  return new Intl.NumberFormat(tag, { maximumFractionDigits: digits }).format(value);
}

export { isLocale } from './guards';

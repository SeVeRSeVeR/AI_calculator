import { dictionaries, LOCALE_TAG, type Locale } from '../i18n/index';

// Кеш форматтеров: ключ `${locale}:${digits}` — Intl.NumberFormat недешёвый.
const formatterCache = new Map<string, Intl.NumberFormat>();

function formatter(locale: Locale, digits: number): Intl.NumberFormat {
  const key = `${locale}:${digits}`;
  let formatterInstance = formatterCache.get(key);
  if (!formatterInstance) {
    formatterInstance = new Intl.NumberFormat(LOCALE_TAG[locale], { maximumFractionDigits: digits });
    formatterCache.set(key, formatterInstance);
  }
  return formatterInstance;
}

export function num(value: number, digits: 0 | 1 | 2 = 1, locale: Locale = 'ru'): string {
  return formatter(locale, digits).format(value);
}

export function gb(value: number, locale: Locale = 'ru'): string {
  const units = dictionaries[locale].units;
  if (value >= 1024) return `${num(value / 1024, 2, locale)} ${units.tb}`;
  return `${num(value, 1, locale)} ${units.gb}`;
}

export function nvme(value: number, locale: Locale = 'ru'): string {
  const units = dictionaries[locale].units;
  if (value >= 1024) return `${num(value / 1024, value % 1024 === 0 ? 0 : 1, locale)} ${units.tb}`;
  return `${num(value, 0, locale)} ${units.gb}`;
}

export function tokens(value: number): string {
  if (value >= 1_000_000) return `${num(value / 1_000_000, 2)}M`;
  if (value >= 1000) return `${num(value / 1000, 1)}K`;
  return String(value);
}

export function pct(value: number, locale: Locale = 'ru'): string {
  return `${num(value * 100, 1, locale)}%`;
}

export function money(value: number | null | undefined, locale: Locale = 'ru'): string {
  if (value === null || value === undefined) return '—';
  return `$${formatter(locale, 0).format(value)}`;
}

export function tps(value: number, locale: Locale = 'ru'): string {
  if (value >= 100) return `${num(value, 0, locale)}`;
  if (value >= 10) return `${num(value, 1, locale)}`;
  return `${num(value, 2, locale)}`;
}
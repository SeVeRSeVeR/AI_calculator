import type { ru } from './ru';

/** Глубокая «разморозка» literal-типов `as const`: строки → string, readonly → mutable. */
type DeepMutable<T> = T extends (...args: infer A) => infer R
  ? (...args: A) => R
  : T extends string
    ? string
    : T extends object
      ? { -readonly [K in keyof T]: DeepMutable<T[K]> }
      : T;

/** Форма словаря. en.ts типизируется как Dict — расхождения ключей ловит typecheck. */
export type Dict = DeepMutable<typeof ru>;

export type Locale = 'ru' | 'en';

export const LOCALES: Locale[] = ['ru', 'en'];

/** Тег Intl-локали для числового форматирования. */
export const LOCALE_TAG: Record<Locale, string> = { ru: 'ru-RU', en: 'en-US' };

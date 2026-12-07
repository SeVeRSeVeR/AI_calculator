import { useAppStore } from '../state/store';
import { dictionaries, type Dict, type Locale } from './index';

/**
 * Доступ к текущему словарю и локали.
 * Вынесен в отдельный файл, чтобы store не зависел от модуля с хуком (без циклов).
 */
export function useI18n(): { locale: Locale; t: Dict } {
  const locale = useAppStore((state) => state.locale);
  return { locale, t: dictionaries[locale] };
}

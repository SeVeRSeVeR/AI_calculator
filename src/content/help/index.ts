import type { Locale } from '../../i18n/types';
import { helpEn } from './en';
import { helpRu } from './ru';
import type { HelpContent, HelpSection } from './types';

export type { HelpBlock, HelpContent, HelpEntry, HelpSection } from './types';

const contentByLocale: Record<Locale, HelpContent> = { ru: helpRu, en: helpEn };

export function getHelpContent(locale: Locale): HelpContent {
  return contentByLocale[locale] ?? helpRu;
}

/** Текст блока для поиска: всё содержимое, кроме кода (команды ищутся по названиям полей). */
function blockText(block: HelpSection['entries'][number]['blocks'][number]): string {
  switch (block.type) {
    case 'p':
    case 'note':
      return block.text;
    case 'list':
      return block.items.join(' ');
    case 'code':
      return '';
    case 'table':
      return [...block.head, ...block.rows.flat()].join(' ');
  }
}

function entryText(entry: HelpContent['sections'][number]['entries'][number]): string {
  return [entry.title, ...entry.blocks.map(blockText)].join(' ').toLowerCase();
}

/**
 * Клиентский поиск: пустой запрос → полный контент; иначе отбираются записи,
 * совпавшие с запросом по заголовку или тексту (регистронезависимо).
 * Если совпал заголовок раздела — показываем все его записи.
 */
export function searchHelp(content: HelpContent, rawQuery: string): HelpSection[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return content.sections;

  const sections: HelpSection[] = [];
  for (const section of content.sections) {
    // Интерактивные разделы (модели) фильтруются собственным UI, в поиск не включаем их записи.
    if (section.interactive) {
      sections.push(section);
      continue;
    }
    const sectionMatches =
      section.title.toLowerCase().includes(query) || (section.intro ?? '').toLowerCase().includes(query);
    const entries = sectionMatches
      ? section.entries
      : section.entries.filter((entry) => entryText(entry).includes(query));
    if (entries.length > 0) sections.push({ ...section, entries });
  }
  return sections;
}
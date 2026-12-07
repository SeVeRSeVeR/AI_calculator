import { describe, expect, it } from 'vitest';
import { getHelpContent, searchHelp } from '../src/content/help';
import type { HelpBlock } from '../src/content/help';
import { buildHelpHash, parseHash } from '../src/state/help';

function allBlocks(content: ReturnType<typeof getHelpContent>): HelpBlock[] {
  return content.sections.flatMap((section) => section.entries.flatMap((entry) => entry.blocks));
}

describe('модуль «Помощь»', () => {
  it('34. Хэш-роут #help/<section>/<entry>: build ↔ parse', () => {
    expect(buildHelpHash()).toBe('#help/choose');
    expect(buildHelpHash('deploy')).toBe('#help/deploy');
    expect(buildHelpHash('deploy', 'basalt')).toBe('#help/deploy/basalt');

    expect(parseHash('#help/deploy/basalt')).toEqual({ open: true, section: 'deploy', entry: 'basalt' });
    expect(parseHash('#help/glossary')).toEqual({ open: true, section: 'glossary', entry: null });
    expect(parseHash('#help')).toBeNull();
    expect(parseHash('#main')).toBeNull();
    expect(parseHash('')).toBeNull();
  });

  it('35. Контент RU и EN паритен: те же разделы и записи, непустые заголовки', () => {
    const ru = getHelpContent('ru');
    const en = getHelpContent('en');

    const shape = (content: typeof ru) =>
      content.sections.map((section) => ({
        id: section.id,
        entries: section.entries.map((entry) => entry.id),
      }));

    expect(shape(en)).toEqual(shape(ru));
    expect(ru.sections.length).toBe(4);
    for (const section of ru.sections) {
      expect(section.title.trim()).not.toBe('');
      expect(section.entries.length).toBeGreaterThan(0);
      for (const entry of section.entries) {
        expect(entry.title.trim(), `запись ${section.id}/${entry.id} без заголовка`).not.toBe('');
        expect(entry.blocks.length, `запись ${section.id}/${entry.id} без блоков`).toBeGreaterThan(0);
      }
    }
  });

  it('36. Блоки корректны: таблицы прямоугольные, code непустой, типы из дозволенного', () => {
    const allowed = new Set(['p', 'list', 'code', 'table', 'note']);
    for (const locale of ['ru', 'en'] as const) {
      const content = getHelpContent(locale);
      for (const block of allBlocks(content)) {
        expect(allowed.has(block.type), `${locale}: неизвестный тип блока ${block.type}`).toBe(true);
        if (block.type === 'table') {
          for (const row of block.rows) {
            expect(row.length, `${locale}: строка таблицы не совпадает с шапкой`).toBe(block.head.length);
          }
        }
        if (block.type === 'code') {
          expect(block.code.trim()).not.toBe('');
        }
        if (block.type === 'list') {
          expect(block.items.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('37. searchHelp: пустой запрос → всё; поиск по заголовку, тексту и названию раздела', () => {
    const content = getHelpContent('ru');
    expect(searchHelp(content, '')).toHaveLength(content.sections.length);
    expect(searchHelp(content, '   ')).toHaveLength(content.sections.length);

    // По заголовку записи.
    const byEntry = searchHelp(content, 'глоссарий');
    expect(byEntry.map((s) => s.id)).toContain('glossary');

    // По тексту внутри блоков (KV-кеш упоминается во многих записях).
    const byText = searchHelp(content, 'kv-кеш');
    expect(byText.length).toBeGreaterThan(0);
    for (const section of byText) {
      for (const entry of section.entries) {
        const text = [entry.title, ...entry.blocks.flatMap((b) =>
          b.type === 'p' || b.type === 'note' ? [b.text] : b.type === 'list' ? b.items : [],
        )].join(' ');
        expect(text.toLowerCase()).toContain('kv-кеш');
      }
    }

    // По названию раздела → все его записи.
    const deploySection = content.sections.find((s) => s.id === 'deploy')!;
    const bySection = searchHelp(content, 'как развернуть');
    const deployFound = bySection.find((s) => s.id === 'deploy');
    expect(deployFound?.entries).toHaveLength(deploySection.entries.length);

    // Пустой результат.
    expect(searchHelp(content, 'zzz-запрос-которого-нет')).toHaveLength(0);
  });

  it('38. Английский контент реально переводится (заголовки разделов отличаются)', () => {
    const ru = getHelpContent('ru');
    const en = getHelpContent('en');
    for (let i = 0; i < ru.sections.length; i += 1) {
      // «FAQ» одинаков в обеих локалях — это нейтральный термин.
      if (ru.sections[i].title === 'FAQ') continue;
      expect(en.sections[i].title).not.toBe(ru.sections[i].title);
    }
    expect(getHelpContent('ru').sections[0].title).toBe('Как выбрать');
    expect(getHelpContent('en').sections[0].title).toBe('How to choose');
  });
});
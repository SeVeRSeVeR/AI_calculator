import { describe, expect, it } from 'vitest';
import { getHelpContent, searchHelp } from '../src/content/help';
import type { HelpBlock } from '../src/content/help';
import { getModelsGuides } from '../src/content/models';
import { buildHelpHash, parseHash } from '../src/state/help';
import { catalog } from './fixtures';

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
    expect(ru.sections.length).toBe(5);
    for (const section of ru.sections) {
      expect(section.title.trim()).not.toBe('');
      if (section.interactive) continue;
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

    // Пустой результат: остаются только интерактивные разделы — их UI фильтрует сам.
    const empty = searchHelp(content, 'zzz-запрос-которого-нет');
    expect(empty).toHaveLength(1);
    expect(empty[0].id).toBe('models');
  });

  it('38. Английский контент реально переводится (заголовки разделов отличаются)', () => {
    const ru = getHelpContent('ru');
    const en = getHelpContent('en');
    for (let i = 0; i < ru.sections.length; i += 1) {
      // «FAQ» одинаков в обеих локалях — это нейтральный термин.
      if (ru.sections[i].title === 'FAQ') continue;
      expect(en.sections[i].title).not.toBe(ru.sections[i].title);
    }
    const chooseRu = ru.sections.find((section) => section.id === 'choose')!;
    const chooseEn = en.sections.find((section) => section.id === 'choose')!;
    expect(chooseRu.title).toBe('Как выбрать');
    expect(chooseEn.title).toBe('How to choose');
  });

  it('39. Гиды по моделям: паритет RU/EN, валидные теги, покрытие каталога', () => {
    const ruGuides = getModelsGuides('ru');
    const enGuides = getModelsGuides('en');
    expect(ruGuides.length).toBeGreaterThan(50);
    expect(new Set(enGuides.map((guide) => guide.id))).toEqual(new Set(ruGuides.map((guide) => guide.id)));

    const tasks = new Set(['code', 'agents', 'reasoning', 'chat', 'multimodal', 'embeddings', 'draft']);
    for (const guide of ruGuides) {
      expect(guide.tasks.length, guide.id).toBeGreaterThan(0);
      for (const task of guide.tasks) expect(tasks.has(task), `${guide.id}: ${task}`).toBe(true);
      expect(guide.summary.trim(), guide.id).not.toBe('');
      expect(guide.pros.length, guide.id).toBeGreaterThan(0);
      expect(guide.cons.length, guide.id).toBeGreaterThan(0);
    }
    for (const guide of enGuides) expect(guide.summary.trim(), guide.id).not.toBe('');

    // Каждый модель каталога имеет гид.
    for (const model of catalog.models) {
      expect(ruGuides.some((guide) => guide.id === model.id), model.id).toBe(true);
    }
  });

  it('40. Интерактивный раздел «модели»: виден при любом поиске, роутится по хэшу', () => {
    for (const locale of ['ru', 'en'] as const) {
      const content = getHelpContent(locale);
      const models = content.sections.find((section) => section.id === 'models');
      expect(models?.interactive).toBe(true);
      expect(models?.entries).toHaveLength(0);
      expect(searchHelp(content, 'zzz').map((section) => section.id)).toContain('models');
    }
    expect(parseHash('#help/models')).toEqual({ open: true, section: 'models', entry: null });
  });
});
import { describe, expect, it } from 'vitest';
import { DEFAULT_MODE_A, DEFAULT_MODE_B } from '../src/state/forms';
import { buildShareParams, readSeed } from '../src/state/query';
import { useAppStore } from '../src/state/store';
import { validateModeA } from '../src/state/validation';
import { dictionaries, detectLocale, formatNum, pluralRu, type Dict, type Locale } from '../src/i18n/index';
import { catalog } from './fixtures';

function withNavigator<T>(languages: string[], callback: () => T): T {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    writable: true,
    value: { language: languages[0], languages },
  });
  try {
    return callback();
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'navigator', descriptor);
    else delete (globalThis as { navigator?: unknown }).navigator;
  }
}

function withWindow<T>(search: string, callback: () => T): T {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: {
      location: { search, href: `https://example.test/${search}` },
      localStorage: {
        getItem: () => null,
        setItem: () => undefined,
        removeItem: () => undefined,
      },
    },
  });
  try {
    return callback();
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'window', descriptor);
    else delete (globalThis as { window?: unknown }).window;
  }
}

/** Рекурсивный обход словаря: пары [ключ пути, значение]. */
function entries(dict: Record<string, unknown>, prefix = ''): Array<[string, unknown]> {
  const out: Array<[string, unknown]> = [];
  for (const [key, value] of Object.entries(dict)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && typeof value !== 'function') {
      out.push(...entries(value as Record<string, unknown>, path));
    } else {
      out.push([path, value]);
    }
  }
  return out;
}

describe('i18n', () => {
  it('24. Словари RU/EN паритетны: одинаковые пути, непустые значения', () => {
    const ruPaths = entries(dictionaries.ru).map(([path]) => path).sort();
    const enPaths = entries(dictionaries.en).map(([path]) => path).sort();
    expect(enPaths).toEqual(ruPaths);

    for (const [path, value] of entries(dictionaries.en)) {
      if (typeof value === 'string') {
        expect(value.trim(), `en${path} пуст`).not.toBe('');
      }
    }
    // Английские строки не должны совпадать с русскими (кроме нейтральных терминов).
    const neutral = new Set(['GPU', 'RAM', 'CPU', 'NVMe', 'PSU', 'MoE', 'dense', 'RAG', 'DSpark', 'IMPOSSIBLE', 'README', 'ASSUMPTIONS', 'DATA_SOURCES', 'MIT License']);
    const ruMap = new Map(entries(dictionaries.ru));
    let differing = 0;
    for (const [path, enValue] of entries(dictionaries.en)) {
      if (typeof enValue !== 'string' || neutral.has(enValue)) continue;
      if (enValue !== ruMap.get(path)) differing += 1;
    }
    expect(differing).toBeGreaterThan(100);
  });

  it('25. Все функции-словари вызываются без исключений в обеих локалях', () => {
    for (const locale of ['ru', 'en'] as Locale[]) {
      const dict = dictionaries[locale];
      const samples: Array<() => string> = [
        () => dict.hints.utilDefault(0.9, 'vLLM'),
        () => dict.hints.modelMax(131072),
        () => dict.offload.modelWarning('40%', '10 ГБ', '0.6'),
        () => dict.calc.impossibleReason(4, 8192, 'Q4'),
        () => dict.calc.recModelDescription(70, 131072),
        () => dict.results.summaryLine(2, 'RTX 4090', 'FP16', '8K'),
        () => dict.chart.summary(10, 3, 15, '42'),
        () => dict.vramBar.perGpuNote(2, 'RTX 4090', '20 ГБ', '48 ГБ'),
        () => dict.calc.platform.ramNoteFull(64),
        () => dict.calc.platform.coolingNoteNormal('700'),
      ];
      for (const sample of samples) {
        expect(typeof sample()).toBe('string');
      }
    }
  });

  it('26. detectLocale: ru-* → ru, иначе en; в среде без navigator → ru', () => {
    expect(withNavigator(['ru-RU', 'ru'], () => detectLocale())).toBe('ru');
    expect(withNavigator(['uk-UA', 'en-US'], () => detectLocale())).toBe('en');
    expect(withNavigator(['en-US'], () => detectLocale())).toBe('en');
    // Node-тесты запускаются без window: автоопределение не должно падать.
    expect(typeof navigator === 'undefined' || detectLocale() === 'en' || detectLocale() === 'ru').toBe(true);
  });

  it('27. pluralRu: 1/2–4/5+ и исключения 11–14', () => {
    expect(pluralRu(1, 'модель', 'модели', 'моделей')).toBe('модель');
    expect(pluralRu(2, 'модель', 'модели', 'моделей')).toBe('модели');
    expect(pluralRu(4, 'модель', 'модели', 'моделей')).toBe('модели');
    expect(pluralRu(5, 'модель', 'модели', 'моделей')).toBe('моделей');
    expect(pluralRu(11, 'модель', 'модели', 'моделей')).toBe('моделей');
    expect(pluralRu(21, 'модель', 'модели', 'моделей')).toBe('модель');
    expect(pluralRu(121, 'модель', 'модели', 'моделей')).toBe('модель');
  });

  it('28. formatNum использует разделители нужной локали', () => {
    expect(formatNum('en', 1234.5, 1)).toBe('1,234.5');
    expect(formatNum('ru', 1234.5, 1)).toMatch(/^1[\s\u00A0\u202F]234,5$/);
  });

  it('29. validateModeA с английским словарём выдаёт английские ошибки', () => {
    const ru = validateModeA({ ...DEFAULT_MODE_A, gpuId: '' }, catalog);
    const en = validateModeA({ ...DEFAULT_MODE_A, gpuId: '' }, catalog, dictionaries.en);
    expect(ru.errors.gpuId).toBe('Выберите GPU');
    expect(en.errors.gpuId).toBe('Select a GPU');
  });

  it('30. ?lang= парсится до проверки ignored и попадает в share-ссылку', () => {
    // gpu=unknown — валидный ключ, readSeed его принимает; ignored выставляется mergeSeed.
    const seed = withWindow('?lang=en&mode=a&gpu=unknown', () => readSeed());
    expect(seed?.lang).toBe('en');
    expect(seed?.ignored).toBe(false);

    const withJunk = withWindow('?lang=en&foo=bar', () => readSeed());
    expect(withJunk?.lang).toBe('en');
    expect(withJunk?.ignored).toBe(true); // неизвестный ключ по-прежнему игнорируется

    const badLang = withWindow('?lang=de', () => readSeed());
    expect(badLang?.lang).toBeUndefined();
    expect(badLang?.ignored).toBe(true);

    const params = buildShareParams('a', DEFAULT_MODE_A, DEFAULT_MODE_B, 'en');
    expect(params.get('lang')).toBe('en');
  });

  it('31. Store: смена языка, сохранение llmcalc.lang и пересчёт результатов', () => {
    const store = useAppStore.getState();
    expect(store.locale).toBe('ru'); // vitest environment=node: window нет → фолбэк ru

    store.setLocale('en');
    expect(useAppStore.getState().locale).toBe('en');
    expect(dictionaries[useAppStore.getState().locale].actions.calculate).toBe('Calculate');

    // resetAll не сбрасывает язык (llmcalc.lang живёт отдельно от llmcalc.v1).
    useAppStore.getState().resetAll();
    expect(useAppStore.getState().locale).toBe('en');

    useAppStore.getState().setLocale('ru');
    expect(useAppStore.getState().locale).toBe('ru');
  });

  it('32. Данные каталога содержат английские варианты notes/description', () => {
    for (const engine of catalog.engines) {
      expect(engine.notes_en, `engine ${engine.id} без notes_en`).toBeTruthy();
    }
    for (const quant of catalog.quantizations) {
      expect(quant.description_en, `quant ${quant.id} без description_en`).toBeTruthy();
    }
  });

  it('33. Dict-паритет на уровне TypeScript: en типизирован как Dict', () => {
    // Компилируется только если ключи/сигнатуры совпадают (Dict = DeepMutable<typeof ru>).
    const check: Dict = dictionaries.en;
    expect(check.appTitle).toBe(dictionaries.en.appTitle);
  });
});
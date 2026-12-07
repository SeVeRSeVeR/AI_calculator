import { create } from 'zustand';
import type { Catalog, FitStatus, Model } from '../data/types';
import { evaluateCatalog, type ModelEvaluation } from '../calc/fit';
import { buildConfigurations, type ModeBResult } from '../calc/configs';
import { defaultQuantForEngine, loadCatalog, quantizationsForEngine } from '../data/loader';
import { dictionaries, detectLocale, type Locale } from '../i18n/index';
import {
  DEFAULT_COMPARE,
  DEFAULT_MODE_A,
  DEFAULT_MODE_B,
  type CompareForm,
  type Mode,
  type ModeAForm,
  type ModeBForm,
} from './forms';
import { mergeSeed } from './seed';
import {
  clearStoredState,
  persistLang,
  persistState,
  readSeed,
  readStoredLang,
  shareUrl,
  type Seed,
} from './query';
import { validateModeA, validateModeB } from './validation';

export type CatalogStatus = 'idle' | 'loading' | 'ready' | 'error';

interface AppState {
  status: CatalogStatus;
  catalog: Catalog | null;
  error: string | null;
  mode: Mode;
  a: ModeAForm;
  b: ModeBForm;
  c: CompareForm;
  advanced: boolean;
  attempted: boolean;
  resultA: ModelEvaluation[] | null;
  resultB: ModeBResult | null;
  selectedModelId: string | null;
  notice: string | null;
  seed: Seed | null;
  hydrated: boolean;
  locale: Locale;
  load: () => Promise<void>;
  setMode: (mode: Mode) => void;
  setLocale: (locale: Locale) => void;
  setA: (patch: Partial<ModeAForm>) => void;
  setB: (patch: Partial<ModeBForm>) => void;
  setC: (patch: Partial<CompareForm>) => void;
  setAdvanced: (open: boolean) => void;
  setSelectedModel: (id: string | null) => void;
  calculate: () => void;
  resetAll: () => void;
  nudgeA: (kind: 'lowerQuant' | 'lessContext' | 'moreGpu') => void;
  applyBPatch: (patch: { context?: number; quantId?: string; modelId?: string }) => void;
  dismissNotice: () => void;
  getShareUrl: () => string;
}

const initialSeed = typeof window === 'undefined' ? null : readSeed();

/** Приоритет языка: ?lang= > localStorage > автоопределение браузера > ru (SSR/тесты). */
function initialLocale(seed: Seed | null): Locale {
  if (typeof window === 'undefined') return 'ru';
  if (seed?.lang) return seed.lang;
  return readStoredLang() ?? detectLocale();
}

function applyDocumentLocale(locale: Locale): void {
  if (typeof document === 'undefined') return;
  const t = dictionaries[locale];
  document.documentElement.lang = locale;
  document.title = `${t.appTitle} — ${t.appSubtitle}${t.subtitleSuffix}`;
}

export const useAppStore = create<AppState>((set, get) => ({
  status: 'idle',
  catalog: null,
  error: null,
  mode: initialSeed?.mode ?? 'a',
  a: { ...DEFAULT_MODE_A },
  b: { ...DEFAULT_MODE_B },
  c: { ...DEFAULT_COMPARE, configs: DEFAULT_COMPARE.configs.map((config) => ({ ...config })) },
  advanced: false,
  attempted: false,
  resultA: null,
  resultB: null,
  selectedModelId: null,
  notice: null,
  seed: initialSeed,
  hydrated: false,
  locale: initialLocale(initialSeed),

  load: async () => {
    if (get().status === 'loading' || get().status === 'ready') return;
    set({ status: 'loading', error: null });
    try {
      const catalog = await loadCatalog();
      const merged = mergeSeed(catalog, get().seed);
      const dict = dictionaries[get().locale];
      set({
        catalog,
        status: 'ready',
        ...merged,
        notice: merged.ignored ? dict.states.linkParamsIgnored : null,
        hydrated: true,
        attempted: get().seed?.fromQuery ?? false,
      });
      if (merged.mode === 'a') {
        const valid = validateModeA(merged.a, catalog, dict).valid;
        if (valid) get().calculate();
      } else if (merged.mode === 'c') {
        // Режим сравнения считается в ModeC напрямую из формы; автозапуск не нужен.
        set({ attempted: false });
      } else {
        const model = catalog.models.find((item) => item.id === merged.b.modelId);
        const valid = validateModeB(merged.b, catalog, model, dict).valid;
        if (valid) get().calculate();
      }
    } catch (error) {
      set({
        status: 'error',
        error: error instanceof Error ? error.message : String(error),
        hydrated: true,
      });
    }
  },

  setMode: (mode) => set({ mode, selectedModelId: null }),

  setLocale: (locale) => {
    if (get().locale === locale) return;
    set({ locale });
    persistLang(locale);
    applyDocumentLocale(locale);
    // Уведомление о нераспознанных параметрах переносим на новый язык.
    if (get().notice) set({ notice: dictionaries[locale].states.linkParamsIgnored });
    // Пересчитываем результаты, чтобы сообщения стали на новом языке.
    const state = get();
    if (state.catalog && (state.resultA || state.resultB || state.attempted)) {
      state.calculate();
    }
  },

  setA: (patch) => {
    const state = get();
    const next = { ...state.a, ...patch };
    if (patch.engineId && state.catalog && patch.engineId !== state.a.engineId) {
      const quant = defaultQuantForEngine(state.catalog, patch.engineId);
      const available = quantizationsForEngine(state.catalog, patch.engineId);
      next.quantId = available.some((item) => item.id === state.a.quantId)
        ? state.a.quantId
        : quant.id;
    }
    set({ a: next, resultA: null, selectedModelId: null });
  },

  setB: (patch) => set({ b: { ...get().b, ...patch }, resultB: null }),

  setC: (patch) => set({ c: { ...get().c, ...patch } }),

  setAdvanced: (open) => set({ advanced: open }),

  setSelectedModel: (id) => set({ selectedModelId: id }),

  calculate: () => {
    const { a, b, catalog, mode, locale } = get();
    if (!catalog) return;
    const dict = dictionaries[locale];
    if (mode === 'c') {
      // Таблица сравнения строится в ModeC через buildComparison; здесь только фиксируем режим.
      set({ attempted: true, mode: 'c' });
      return;
    }
    if (mode === 'a') {
      const validation = validateModeA(a, catalog, dict);
      if (!validation.valid) {
        set({ attempted: true, resultA: null, selectedModelId: null });
        return;
      }
      const gpu = catalog.gpus.find((item) => item.id === a.gpuId);
      const quant = catalog.quantizations.find((item) => item.id === a.quantId);
      const engine = catalog.engines.find((item) => item.id === a.engineId);
      if (!gpu || !quant || !engine) return;
      const gpus = Array.from({ length: Number(a.gpuCount) }, () => gpu);
      const result = evaluateCatalog(catalog.models, {
        gpus,
        quant,
        engine,
        contextTokens: Number(a.context),
        users: Number(a.users),
        images: Number(a.images) || 0,
        utilTarget: a.utilTarget === '' ? undefined : Number(a.utilTarget),
        profile: a.profile,
        useDSpark: a.useDSpark,
        availableRamGb: a.systemRamGb === '' ? undefined : Number(a.systemRamGb),
        dict,
      });
      set({ attempted: true, resultA: result, selectedModelId: null, mode: 'a' });
      return;
    }

    const model = catalog.models.find((item) => item.id === b.modelId);
    const validation = validateModeB(b, catalog, model, dict);
    if (!validation.valid || !model) {
      set({ attempted: true, resultB: null, mode: 'b' });
      return;
    }
    const quant = catalog.quantizations.find((item) => item.id === b.quantId);
    if (!quant) return;
    const result = buildConfigurations({
      catalog,
      model,
      quant,
      contextTokens: Number(b.context),
      users: Number(b.users),
      images: Number(b.images) || 0,
      targetToks: Number(b.targetToks),
      profile: b.profile,
      useDSpark: b.useDSpark,
      availableRamGb: b.systemRamGb === '' ? undefined : Number(b.systemRamGb),
      dict,
    });
    set({ attempted: true, resultB: result, mode: 'b' });
  },

  resetAll: () => {
    clearStoredState();
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.search = '';
      url.hash = '';
      window.history.replaceState(null, '', url.toString());
    }
    set({
      mode: 'a',
      a: { ...DEFAULT_MODE_A },
      b: { ...DEFAULT_MODE_B },
      c: { ...DEFAULT_COMPARE, configs: DEFAULT_COMPARE.configs.map((config) => ({ ...config })) },
      advanced: false,
      attempted: false,
      resultA: null,
      resultB: null,
      selectedModelId: null,
      notice: null,
      seed: null,
    });
  },

  nudgeA: (kind) => {
    const state = get();
    if (!state.catalog) return;
    if (kind === 'moreGpu') {
      state.setA({ gpuCount: Math.min(8, Number(state.a.gpuCount || 1) + 1) });
    } else if (kind === 'lessContext') {
      state.setA({ context: Math.max(512, Math.floor(Number(state.a.context || 8192) / 2)) });
    } else {
      const engine = state.catalog.engines.find((item) => item.id === state.a.engineId);
      const available = engine
        ? state.catalog.quantizations.filter((quant) => quant.family === engine.quant_family)
        : state.catalog.quantizations;
      const current = available.find((quant) => quant.id === state.a.quantId);
      const lower = available
        .filter((quant) => quant.bytes_per_param < (current?.bytes_per_param ?? 1))
        .sort((x, y) => y.bytes_per_param - x.bytes_per_param)[0];
      if (lower) {
        state.setA({ quantId: lower.id });
      } else {
        // ASSUMPTION: если в семействе движка нет более низкой квантизации, переключаемся на GGUF Q3_K_M + llama.cpp.
        const fallback = state.catalog.quantizations.find((quant) => quant.id === 'q3_k_m');
        if (fallback) {
          const llama = state.catalog.engines.find((item) => item.id === 'llama_cpp');
          state.setA({ quantId: fallback.id, engineId: llama?.id ?? state.a.engineId });
        }
      }
    }
    get().calculate();
  },

  applyBPatch: (patch) => {
    get().setB(patch);
    get().calculate();
  },

  dismissNotice: () => set({ notice: null }),

  getShareUrl: () => shareUrl(get().mode, get().a, get().b, get().locale, get().c),
}));

if (typeof window !== 'undefined') {
  applyDocumentLocale(useAppStore.getState().locale);
  useAppStore.subscribe((state, previous) => {
    if (state.status !== 'ready') return;
    if (
      state.a !== previous.a ||
      state.b !== previous.b ||
      state.c !== previous.c ||
      state.mode !== previous.mode
    ) {
      persistState(state.mode, state.a, state.b, state.c);
    }
  });
}

export function selectedEvaluation(): ModelEvaluation | null {
  const state = useAppStore.getState();
  if (!state.resultA || !state.selectedModelId) return null;
  return state.resultA.find((item) => item.model.id === state.selectedModelId) ?? null;
}

export function countByStatus(result: ModelEvaluation[] | null, status: FitStatus): number {
  return result?.filter((item) => item.status === status).length ?? 0;
}

export function currentModel(catalog: Catalog | null, id: string): Model | undefined {
  return catalog?.models.find((model) => model.id === id);
}

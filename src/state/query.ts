import type { Profile } from '../data/types';
import { isLocale, type Locale } from '../i18n/index';
import {
  DEFAULT_COMPARE,
  DEFAULT_MODE_A,
  DEFAULT_MODE_B,
  MAX_COMPARE_CONFIGS,
  PROFILES,
  STORAGE_KEY,
  type CompareConfigForm,
  type CompareForm,
  type Mode,
  type ModeAForm,
  type ModeBForm,
} from './forms';

export interface Seed {
  mode?: Mode;
  a?: Partial<ModeAForm>;
  b?: Partial<ModeBForm>;
  c?: Partial<CompareForm>;
  /** ?lang= из query — имеет приоритет над localStorage и автоопределением. */
  lang?: Locale;
  fromQuery: boolean;
  ignored: boolean;
}

function parseInteger(raw: string | null, min: number, max: number): number | undefined {
  if (raw === null || raw.trim() === '') return undefined;
  if (!/^-?\d+$/.test(raw.trim())) return undefined;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) return undefined;
  return value;
}

function parseFloatParam(raw: string | null, min: number, max: number): number | undefined {
  if (raw === null || raw.trim() === '') return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < min || value > max) return undefined;
  return value;
}

const QUERY_KEYS = new Set([
  'mode', 'gpu', 'n', 'ctx', 'u', 'images', 'ram', 'q', 'e', 'profile', 'util', 'target', 'model', 'ds', 'lang', 'cmp',
]);

/** Диапазон системной RAM в query/seed/формах, ГБ. */
export const RAM_MIN_GB = 4;
export const RAM_MAX_GB = 2048;

export function readSeed(): Seed | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  if (params.size === 0) return readStoredSeed();

  const ignoredKeys: string[] = [];
  const a: Partial<ModeAForm> = {};
  const b: Partial<ModeBForm> = {};
  let lang: Locale | undefined;
  let c: Partial<CompareForm> | undefined;
  let ignored = false;

  for (const key of params.keys()) {
    if (!QUERY_KEYS.has(key)) {
      ignoredKeys.push(key);
      ignored = true;
    }
  }

  const langRaw = params.get('lang');
  if (isLocale(langRaw)) lang = langRaw;
  else if (langRaw !== null) ignored = true;

  const modeRaw = params.get('mode');
  let mode: Mode | undefined;
  if (modeRaw === 'a' || modeRaw === 'b' || modeRaw === 'c') mode = modeRaw;
  else if (modeRaw !== null) ignored = true;

  const gpu = params.get('gpu');
  if (gpu) a.gpuId = gpu;
  else if (gpu !== null) ignored = true;

  const model = params.get('model');
  if (model) b.modelId = model;
  else if (model !== null) ignored = true;

  const n = parseInteger(params.get('n'), 1, 8);
  if (n !== undefined) a.gpuCount = n;
  else if (params.has('n')) ignored = true;

  const ctx = parseInteger(params.get('ctx'), 1, 1_048_576);
  if (ctx !== undefined) {
    a.context = ctx;
    b.context = ctx;
  } else if (params.has('ctx')) ignored = true;

  const users = parseInteger(params.get('u'), 1, 10_000);
  if (users !== undefined) {
    a.users = users;
    b.users = users;
  } else if (params.has('u')) ignored = true;

  const images = parseInteger(params.get('images'), 0, 32);
  if (images !== undefined) {
    a.images = images;
    b.images = images;
  } else if (params.has('images')) ignored = true;

  const ram = parseInteger(params.get('ram'), RAM_MIN_GB, RAM_MAX_GB);
  if (ram !== undefined) {
    a.systemRamGb = ram;
    b.systemRamGb = ram;
  } else if (params.has('ram')) ignored = true;

  const target = parseInteger(params.get('target'), 1, 1_000);
  if (target !== undefined) {
    a.targetToks = target;
    b.targetToks = target;
  } else if (params.has('target')) ignored = true;

  const util = parseFloatParam(params.get('util'), 0.8, 0.95);
  if (util !== undefined) a.utilTarget = util;
  else if (params.has('util')) ignored = true;

  const quant = params.get('q');
  if (quant) {
    a.quantId = quant;
    b.quantId = quant;
  } else if (quant !== null) ignored = true;

  const engine = params.get('e');
  if (engine) a.engineId = engine;
  else if (engine !== null) ignored = true;

  const profile = params.get('profile');
  if (profile && PROFILES.includes(profile as Profile)) {
    a.profile = profile as Profile;
    b.profile = profile as Profile;
  } else if (profile !== null) ignored = true;

  const ds = params.get('ds');
  if (ds === '1') {
    a.useDSpark = true;
    b.useDSpark = true;
  } else if (ds === '0') {
    a.useDSpark = false;
    b.useDSpark = false;
  } else if (ds !== null) ignored = true;

  const cmpRaw = params.get('cmp');
  if (cmpRaw !== null) {
    const parsedCmp = parseCompareParam(cmpRaw);
    if (parsedCmp) c = parsedCmp;
    else ignored = true;
  }

  if (!mode) {
    if (c) mode = 'c';
    else if (model || b.modelId) mode = 'b';
    else if (gpu || a.gpuId) mode = 'a';
  }

  if (ignoredKeys.length > 0) ignored = true;

  return { mode, a, b, c, lang, fromQuery: true, ignored };
}

function readStoredSeed(): Seed | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      mode?: Mode;
      a?: Partial<ModeAForm>;
      b?: Partial<ModeBForm>;
      c?: unknown;
    };
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      mode: parsed.mode === 'a' || parsed.mode === 'b' || parsed.mode === 'c' ? parsed.mode : undefined,
      a: sanitizeStoredA(parsed.a),
      b: sanitizeStoredB(parsed.b),
      c: sanitizeStoredC(parsed.c),
      fromQuery: false,
      ignored: false,
    };
  } catch {
    return null;
  }
}

function sanitizeStoredA(raw: Partial<ModeAForm> | undefined): Partial<ModeAForm> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Partial<ModeAForm> = {};
  if (typeof raw.gpuId === 'string') out.gpuId = raw.gpuId;
  if (typeof raw.gpuCount === 'number') out.gpuCount = raw.gpuCount;
  if (typeof raw.context === 'number') out.context = raw.context;
  if (typeof raw.users === 'number') out.users = raw.users;
  if (typeof raw.images === 'number') out.images = raw.images;
  if (typeof raw.systemRamGb === 'number') out.systemRamGb = raw.systemRamGb;
  if (typeof raw.targetToks === 'number') out.targetToks = raw.targetToks;
  if (typeof raw.utilTarget === 'number') out.utilTarget = raw.utilTarget;
  if (typeof raw.quantId === 'string') out.quantId = raw.quantId;
  if (typeof raw.engineId === 'string') out.engineId = raw.engineId;
  if (raw.profile && PROFILES.includes(raw.profile)) out.profile = raw.profile;
  if (typeof raw.useDSpark === 'boolean') out.useDSpark = raw.useDSpark;
  return out;
}

function sanitizeStoredB(raw: Partial<ModeBForm> | undefined): Partial<ModeBForm> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Partial<ModeBForm> = {};
  if (typeof raw.modelId === 'string') out.modelId = raw.modelId;
  if (typeof raw.context === 'number') out.context = raw.context;
  if (typeof raw.users === 'number') out.users = raw.users;
  if (typeof raw.images === 'number') out.images = raw.images;
  if (typeof raw.systemRamGb === 'number') out.systemRamGb = raw.systemRamGb;
  if (typeof raw.targetToks === 'number') out.targetToks = raw.targetToks;
  if (typeof raw.quantId === 'string') out.quantId = raw.quantId;
  if (raw.profile && PROFILES.includes(raw.profile)) out.profile = raw.profile;
  if (typeof raw.useDSpark === 'boolean') out.useDSpark = raw.useDSpark;
  return out;
}

/** Компактная схема cmp-параметра: { c, u, p, r, k: [[gpuId, gpuCount, engineId, modelId, quantId], …] }. */
interface CompareParam {
  c?: number;
  u?: number;
  p?: Profile;
  /** Системная RAM (ГБ), общая для конфигураций. */
  r?: number;
  k?: unknown[];
}

/** Элемент k: массив из 5 строк/числа; невалидный элемент → null. */
function sanitizeCompareConfig(raw: unknown): CompareConfigForm | null {
  if (!Array.isArray(raw) || raw.length !== 5) return null;
  const [gpuId, gpuCount, engineId, modelId, quantId] = raw as unknown[];
  if (
    typeof gpuId !== 'string' ||
    typeof engineId !== 'string' ||
    typeof modelId !== 'string' ||
    typeof quantId !== 'string'
  ) {
    return null;
  }
  const count = typeof gpuCount === 'number' ? parseInteger(String(gpuCount), 1, 8) : undefined;
  return { gpuId, gpuCount: count ?? 1, engineId, modelId, quantId };
}

function parseCompareParam(raw: string): Partial<CompareForm> | null {
  try {
    const parsed = JSON.parse(raw) as CompareParam;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.k)) return null;
    const configs = parsed.k.slice(0, MAX_COMPARE_CONFIGS).map(sanitizeCompareConfig);
    if (configs.length === 0 || configs.some((config) => config === null)) return null;
    const out: Partial<CompareForm> = { configs: configs as CompareConfigForm[] };
    const context = typeof parsed.c === 'number' ? parseInteger(String(parsed.c), 1, 1_048_576) : undefined;
    const users = typeof parsed.u === 'number' ? parseInteger(String(parsed.u), 1, 10_000) : undefined;
    const ram = typeof parsed.r === 'number' ? parseInteger(String(parsed.r), RAM_MIN_GB, RAM_MAX_GB) : undefined;
    if (context !== undefined) out.context = context;
    if (users !== undefined) out.users = users;
    if (ram !== undefined) out.systemRamGb = ram;
    if (parsed.p && PROFILES.includes(parsed.p)) out.profile = parsed.p;
    return out;
  } catch {
    return null;
  }
}

/** Sanitization сохранённой формы сравнения (localStorage). */
function sanitizeStoredC(raw: unknown): Partial<CompareForm> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const parsed = raw as Partial<CompareForm>;
  const out: Partial<CompareForm> = {};
  if (typeof parsed.context === 'number') out.context = parsed.context;
  if (typeof parsed.users === 'number') out.users = parsed.users;
  if (typeof parsed.systemRamGb === 'number') out.systemRamGb = parsed.systemRamGb;
  if (parsed.profile && PROFILES.includes(parsed.profile)) out.profile = parsed.profile;
  if (Array.isArray(parsed.configs)) {
    const configs = parsed.configs
      .slice(0, MAX_COMPARE_CONFIGS)
      .map((config) =>
        sanitizeCompareConfig([config.gpuId, config.gpuCount, config.engineId, config.modelId, config.quantId]),
      )
      .filter((config): config is CompareConfigForm => config !== null);
    if (configs.length > 0) out.configs = configs;
  }
  return out;
}

export function buildShareParams(mode: Mode, a: ModeAForm, b: ModeBForm, locale?: Locale, compare?: CompareForm): URLSearchParams {
  const params = new URLSearchParams();
  params.set('mode', mode);
  if (locale) params.set('lang', locale);
  if (mode === 'a') {
    if (a.gpuId) params.set('gpu', a.gpuId);
    if (a.gpuCount !== '') params.set('n', String(a.gpuCount));
    if (a.context !== '') params.set('ctx', String(a.context));
    if (a.users !== '') params.set('u', String(a.users));
    // Изображения не пишем в ссылку при значении по умолчанию (0).
    if (a.images !== '' && a.images !== 0) params.set('images', String(a.images));
    if (a.systemRamGb !== '') params.set('ram', String(a.systemRamGb));
    if (a.quantId) params.set('q', a.quantId);
    if (a.engineId) params.set('e', a.engineId);
    params.set('profile', a.profile);
    if (a.utilTarget !== '') params.set('util', String(a.utilTarget));
    if (a.targetToks !== '') params.set('target', String(a.targetToks));
    if (a.useDSpark) params.set('ds', '1');
  } else if (mode === 'c' && compare) {
    // Режим сравнения: общая нагрузка + компактный JSON конфигураций.
    if (compare.context !== '') params.set('ctx', String(compare.context));
    if (compare.users !== '') params.set('u', String(compare.users));
    params.set('profile', compare.profile);
    params.set(
      'cmp',
      JSON.stringify({
        c: compare.context === '' ? undefined : compare.context,
        u: compare.users === '' ? undefined : compare.users,
        p: compare.profile,
        r: compare.systemRamGb === '' ? undefined : compare.systemRamGb,
        k: compare.configs.map((config) => [
          config.gpuId,
          config.gpuCount,
          config.engineId,
          config.modelId,
          config.quantId,
        ]),
      }),
    );
  } else {
    if (b.modelId) params.set('model', b.modelId);
    if (b.quantId) params.set('q', b.quantId);
    if (b.context !== '') params.set('ctx', String(b.context));
    if (b.users !== '') params.set('u', String(b.users));
    // Изображения не пишем в ссылку при значении по умолчанию (0).
    if (b.images !== '' && b.images !== 0) params.set('images', String(b.images));
    if (b.systemRamGb !== '') params.set('ram', String(b.systemRamGb));
    if (b.targetToks !== '') params.set('target', String(b.targetToks));
    params.set('profile', b.profile);
    if (b.useDSpark) params.set('ds', '1');
  }
  return params;
}

export function shareUrl(mode: Mode, a: ModeAForm, b: ModeBForm, locale?: Locale, compare?: CompareForm): string {
  const url = new URL(window.location.href);
  url.search = buildShareParams(mode, a, b, locale, compare).toString();
  url.hash = '';
  return url.toString();
}

export function persistState(mode: Mode, a: ModeAForm, b: ModeBForm, compare?: CompareForm): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode, a, b, c: compare }));
  } catch {
    // localStorage может быть недоступен в приватном режиме — молча пропускаем.
  }
}

/** Язык интерфейса хранится отдельно от расчётного состояния: resetAll его не сбрасывает. */
export const LANG_STORAGE_KEY = 'llmcalc.lang';

export function readStoredLang(): Locale | undefined {
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    return isLocale(raw) ? raw : undefined;
  } catch {
    return undefined;
  }
}

export function persistLang(locale: Locale): void {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, locale);
  } catch {
    // ignore
  }
}

export function clearStoredState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function defaults(): { a: ModeAForm; b: ModeBForm; c: CompareForm } {
  return { a: { ...DEFAULT_MODE_A }, b: { ...DEFAULT_MODE_B }, c: { ...DEFAULT_COMPARE, configs: DEFAULT_COMPARE.configs.map((config) => ({ ...config })) } };
}

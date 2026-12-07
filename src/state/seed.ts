import type { Catalog } from '../data/types';
import {
  DEFAULT_COMPARE,
  DEFAULT_MODE_A,
  DEFAULT_MODE_B,
  MAX_COMPARE_CONFIGS,
  PROFILES,
  type CompareConfigForm,
  type CompareForm,
  type Mode,
  type ModeAForm,
  type ModeBForm,
} from './forms';
import { RAM_MAX_GB, RAM_MIN_GB, type Seed } from './query';
import { defaultQuantForEngine } from '../data/loader';

function clampInt(value: number | '', min: number, max: number, fallback: number | ''): number | '' {
  if (value === '' || !Number.isFinite(Number(value)) || !Number.isInteger(Number(value))) return fallback;
  return Math.min(max, Math.max(min, Number(value)));
}

export function mergeSeed(
  catalog: Catalog,
  seed: Seed | null,
): {
  mode: Mode;
  a: ModeAForm;
  b: ModeBForm;
  c: CompareForm;
  ignored: boolean;
} {
  const a: ModeAForm = { ...DEFAULT_MODE_A };
  const b: ModeBForm = { ...DEFAULT_MODE_B };
  const c: CompareForm = {
    ...DEFAULT_COMPARE,
    configs: DEFAULT_COMPARE.configs.map((config) => ({ ...config })),
  };
  let mode: Mode = seed?.mode ?? 'a';
  let ignored = seed?.ignored ?? false;

  if (!seed) return { mode, a, b, c, ignored };

  const rawA = seed.a ?? {};
  const rawB = seed.b ?? {};
  const rawC = seed.c ?? {};
  // Общие query-параметры (ctx, u, q, profile) применяются к обеим формам.
  // Предупреждаем о несовместимости только для активного режима, иначе
  // корректная ссылка режима B ругалась бы на q из формы A и наоборот.
  const activeMode: Mode = seed.mode ?? (rawC.configs ? 'c' : rawB.modelId ? 'b' : 'a');

  if (rawA.engineId) {
    if (catalog.engines.some((engine) => engine.id === rawA.engineId)) a.engineId = rawA.engineId;
    else if (activeMode === 'a') ignored = true;
  }

  if (rawA.quantId) {
    const quant = catalog.quantizations.find((item) => item.id === rawA.quantId);
    const engine = catalog.engines.find((item) => item.id === a.engineId);
    if (quant && engine && quant.family === engine.quant_family) a.quantId = quant.id;
    else {
      a.quantId = defaultQuantForEngine(catalog, a.engineId).id;
      if (activeMode === 'a') ignored = true;
    }
  } else {
    a.quantId = defaultQuantForEngine(catalog, a.engineId).id;
  }

  if (rawA.gpuId) {
    if (catalog.gpus.some((gpu) => gpu.id === rawA.gpuId)) a.gpuId = rawA.gpuId;
    else if (activeMode === 'a') ignored = true;
  }

  a.gpuCount = clampInt(rawA.gpuCount ?? a.gpuCount, 1, 8, 1);
  a.context = clampInt(rawA.context ?? a.context, 1, 1_048_576, 8192);
  a.users = clampInt(rawA.users ?? a.users, 1, 10_000, 1);
  a.images = clampInt(rawA.images ?? a.images, 0, 32, 0);
  a.systemRamGb = clampInt(rawA.systemRamGb ?? a.systemRamGb, RAM_MIN_GB, RAM_MAX_GB, '');
  if (typeof rawA.useDSpark === 'boolean') a.useDSpark = rawA.useDSpark;
  if (rawA.targetToks !== undefined) a.targetToks = clampInt(rawA.targetToks, 1, 1_000, '');
  if (rawA.utilTarget !== undefined) {
    const util = Number(rawA.utilTarget);
    a.utilTarget = Number.isFinite(util) && util >= 0.8 && util <= 0.95 ? util : '';
  }
  if (rawA.profile && PROFILES.includes(rawA.profile)) a.profile = rawA.profile;

  if (rawB.modelId) {
    if (catalog.models.some((model) => model.id === rawB.modelId && !model.is_draft)) b.modelId = rawB.modelId;
    else if (activeMode === 'b') ignored = true;
  }
  if (rawB.quantId) {
    if (catalog.quantizations.some((quant) => quant.id === rawB.quantId)) b.quantId = rawB.quantId;
    else if (activeMode === 'b') ignored = true;
  }
  b.context = clampInt(rawB.context ?? b.context, 1, 1_048_576, 8192);
  b.users = clampInt(rawB.users ?? b.users, 1, 10_000, 1);
  b.images = clampInt(rawB.images ?? b.images, 0, 32, 0);
  b.systemRamGb = clampInt(rawB.systemRamGb ?? b.systemRamGb, RAM_MIN_GB, RAM_MAX_GB, '');
  b.targetToks = clampInt(rawB.targetToks ?? b.targetToks, 1, 1_000, 15);
  if (rawB.profile && PROFILES.includes(rawB.profile)) b.profile = rawB.profile;
  if (typeof rawB.useDSpark === 'boolean') b.useDSpark = rawB.useDSpark;

  // Конфигурации сравнения: каждая валидируется по каталогу; невалидные отбрасываются,
  // при пустом результате — дефолтные две конфигурации.
  c.context = clampInt(rawC.context ?? c.context, 1, 1_048_576, 8192);
  c.users = clampInt(rawC.users ?? c.users, 1, 10_000, 1);
  c.systemRamGb = clampInt(rawC.systemRamGb ?? c.systemRamGb, RAM_MIN_GB, RAM_MAX_GB, '');
  if (rawC.profile && PROFILES.includes(rawC.profile)) c.profile = rawC.profile;
  if (rawC.configs) {
    const validated: CompareConfigForm[] = [];
    for (const config of rawC.configs.slice(0, MAX_COMPARE_CONFIGS)) {
      const gpuOk = catalog.gpus.some((gpu) => gpu.id === config.gpuId);
      const engineOk = catalog.engines.some((engine) => engine.id === config.engineId);
      const modelOk = catalog.models.some((model) => model.id === config.modelId && !model.is_draft);
      const quantOk = catalog.quantizations.some((quant) => quant.id === config.quantId);
      if (gpuOk && engineOk && modelOk && quantOk) {
        validated.push({
          gpuId: config.gpuId,
          gpuCount: clampInt(config.gpuCount ?? 1, 1, 8, 1),
          engineId: config.engineId,
          modelId: config.modelId,
          quantId: config.quantId,
        });
      } else if (activeMode === 'c') {
        ignored = true;
      }
    }
    if (validated.length > 0) c.configs = validated;
    else if (activeMode === 'c') ignored = true;
  }

  if (seed.mode === 'c') mode = 'c';
  else if (seed.mode === 'b' || b.modelId) mode = 'b';
  else if (seed.mode === 'a') mode = 'a';
  else if (rawC.configs) mode = 'c';

  return { mode, a, b, c, ignored };
}

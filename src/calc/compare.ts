import type { Catalog } from '../data/types';
import type { Dict } from '../i18n/index';
import { ru } from '../i18n/index';
import type { CompareConfigForm, CompareForm } from '../state/forms';
import { evaluateModel, type ModelEvaluation } from './fit';
import { recommendPlatform, type PlatformRecommendation } from './platform';

/**
 * Режим сравнения: оценка нескольких конфигураций железа на общей нагрузке.
 * Чистая функция: каталог + форма → строки таблицы (или пометка «строка не заполнена»).
 */

export interface CompareRow {
  /** Порядок конфигурации в форме (0-based). */
  index: number;
  config: CompareConfigForm;
  invalid: boolean;
  evaluation: ModelEvaluation | null;
  platform: PlatformRecommendation | null;
  gpuName: string | null;
  gpuCount: number;
  engineName: string | null;
  modelName: string | null;
  quantName: string | null;
  priceUsd: number | null;
}

function rowShell(index: number, config: CompareConfigForm): CompareRow {
  return {
    index,
    config,
    invalid: true,
    evaluation: null,
    platform: null,
    gpuName: null,
    gpuCount: typeof config.gpuCount === 'number' ? config.gpuCount : 0,
    engineName: null,
    modelName: null,
    quantName: null,
    priceUsd: null,
  };
}

export function buildComparison(catalog: Catalog, form: CompareForm, dict: Dict = ru): CompareRow[] {
  const contextTokens = typeof form.context === 'number' && form.context > 0 ? Math.floor(form.context) : 0;
  const users = typeof form.users === 'number' && form.users > 0 ? Math.floor(form.users) : 0;
  const availableRamGb =
    typeof form.systemRamGb === 'number' && form.systemRamGb > 0 ? form.systemRamGb : undefined;

  return form.configs.map((config, index) => {
    const shell = rowShell(index, config);
    const gpu = catalog.gpus.find((item) => item.id === config.gpuId);
    const engine = catalog.engines.find((item) => item.id === config.engineId);
    const model = catalog.models.find((item) => item.id === config.modelId);
    const quant = catalog.quantizations.find((item) => item.id === config.quantId);
    if (!gpu || !engine || !model || !quant || contextTokens <= 0 || users <= 0) return shell;

    const gpuCount = Math.max(1, Math.min(8, shell.gpuCount));
    const gpus = Array.from({ length: gpuCount }, () => gpu);
    const evaluation = evaluateModel({
      gpus,
      model,
      quant,
      engine,
      contextTokens,
      users,
      profile: form.profile,
      utilTarget: undefined,
      useDSpark: false,
      availableRamGb,
      dict,
    });
    const platform = recommendPlatform(
      {
        gpus,
        cpus: catalog.cpus,
        weightsGb: evaluation.full.weightsGb,
        weightsOffloadedGb: evaluation.weightsOffloadedGb,
        offloadRatio: evaluation.offloadRatio,
        unifiedMemory: gpu.unified_memory,
        availableRamGb,
      },
      dict,
    );
    const gpuPrice = gpu.price_usd ?? null;
    return {
      ...shell,
      invalid: false,
      gpuCount,
      gpuName: gpu.name,
      engineName: engine.name,
      modelName: model.name,
      quantName: quant.name,
      evaluation,
      platform,
      priceUsd: gpuPrice === null ? null : gpuPrice * gpuCount + platform.extraPriceUsd,
    };
  });
}
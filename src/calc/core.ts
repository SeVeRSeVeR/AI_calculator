import type { Engine, Gpu, Interconnect, Model, Profile, Quantization, SpeedEstimate } from '../data/types';
import { ru, type Dict } from '../i18n/index';

/**
 * Вычислительное ядро. Все функции чистые: никакого DOM, fetch и глобального состояния.
 * Версия формул: calc v1.0 (см. ASSUMPTIONS.md).
 */

export const CALC_VERSION = '1.0';
export const WEIGHTS_MULTIPLIER = 1.05; // 5% на эмбеддинги, нормы, метаданные
export const CUDA_CONTEXT_GB = 1.5; // на каждую GPU, а не 0.6
export const WORKSPACE_RATIO = 0.05; // фрагментация + активации
export const NCCL_PCIE_GB = 0.5;
export const NCCL_NVLINK_GB = 0.75;
export const OFFLOAD_SPEED_ALPHA = 2.5;
export const MAX_OFFLOAD_RATIO = 0.5;
// MoE: experts выгружаются в RAM гранулярно (dense-часть остаётся на GPU),
// поэтому предел выгрузки выше, чем для dense-моделей (§6 ASSUMPTIONS).
export const MOE_EXPERT_OFFLOAD_MAX = 0.9;
// Доля routed-экспертов в весах MoE по умолчанию, если модель не указала expert_params_frac.
export const MOE_DEFAULT_EXPERT_FRAC = 0.9;

// DSpark: спекулятивное декодирование с отдельной draft-моделью (EAGLE-style).
// ASSUMPTION: консервативные коэффициенты 1.3× для llama.cpp и 1.5× для vLLM/SGLang;
// в открытых бенчмарках встречается до 1.85×. См. ASSUMPTIONS.md.
export const DSPARK_WEIGHTS_MULTIPLIER = 1.05;
export const DSPARK_SPEEDUP_LLAMA_CPP = 1.3;
export const DSPARK_SPEEDUP_DEFAULT = 1.5;

// ASSUMPTION: профили нагрузки влияют на целевой tok/s и на эффективность батчинга.
// Названия профилей — в словарях i18n (profiles.*).
// kv: нужен ли KV-кеш в расчёте (embeddings-профиль не генерирует токены).
export const PROFILE_SETTINGS: Record<
  Profile,
  { targetToks: number; batchMultiplier: number; kv: boolean }
> = {
  chat: { targetToks: 15, batchMultiplier: 1.0, kv: true },
  rag: { targetToks: 25, batchMultiplier: 0.95, kv: true },
  code: { targetToks: 20, batchMultiplier: 0.9, kv: true },
  batch: { targetToks: 40, batchMultiplier: 1.05, kv: true },
  // ASSUMPTION: агент кода = профиль code + overhead на tool-calling (чуть ниже цель).
  agent: { targetToks: 18, batchMultiplier: 0.9, kv: true },
  // ASSUMPTION: reasoning-модели генерируют длинные цепочки рассуждений; цель ниже.
  reasoning: { targetToks: 12, batchMultiplier: 0.95, kv: true },
  // ASSUMPTION: эмбеддинги не генерируют токены: без KV-кеша, цель — токенов/с «обработки»,
  // батч эффективнее (prefill-нагруженная работа).
  embeddings: { targetToks: 400, batchMultiplier: 1.15, kv: false },
};

// ASSUMPTION: типовое изображение (1024×1024, tile 768) ≈ 1024 vision-токенов в контексте.
export const VISION_TOKENS_PER_IMAGE = 1024;

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const round = (value: number, digits = 2): number => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

export const sum = (values: number[]): number => values.reduce((acc, value) => acc + value, 0);

export function effectiveContext(model: Model, requested: number): number {
  return Math.max(1, Math.min(Math.floor(requested), model.max_context));
}

export function totalPhysicalVramGb(gpus: Gpu[]): number {
  return sum(gpus.map((gpu) => gpu.vram_gb));
}

export function minGpuVramGb(gpus: Gpu[]): number {
  return gpus.length === 0 ? 0 : Math.min(...gpus.map((gpu) => gpu.vram_gb));
}

export function utilTargetFor(engine: Engine, override?: number): number {
  return clamp(override ?? engine.default_util_target, 0.5, 1);
}

/** §4.2. Для MoE всегда params_total_b; для VLM добавляем vision-энкодер. */
export function weightsGb(model: Model, quant: Quantization): number {
  const vision = model.modality === 'multimodal' ? model.vision_encoder_gb ?? 0 : 0;
  return model.params_total_b * quant.bytes_per_param * WEIGHTS_MULTIPLIER + vision;
}

/** Токенов, которые изображения добавляют в контекст мультимодальной модели. */
export function imageContextTokens(model: Model, images?: number): number {
  return model.modality === 'multimodal' ? (images ?? 0) * VISION_TOKENS_PER_IMAGE : 0;
}

/** Нужен ли KV-кеш для пары профиль+модель (embeddings-профиль и модели-эмбеддинги — нет). */
export function kvEnabledFor(profile: Profile | undefined, model: Model): boolean {
  return PROFILE_SETTINGS[profile ?? 'chat'].kv && model.modality !== 'embeddings';
}

/** DSpark draft-модель для целевой модели (по dspark_target_models). */
export function findDraftModel(models: Model[], targetModelId: string): Model | null {
  return (
    models.find(
      (model) => model.is_draft && (model.dspark_target_models ?? []).includes(targetModelId),
    ) ?? null
  );
}

/** W_draft_gb = draft.params_total_b * quant.bytes_per_param * 1.05. */
export function dsparkDraftWeightsGb(draftModel: Model, quant: Quantization): number {
  return draftModel.params_total_b * quant.bytes_per_param * DSPARK_WEIGHTS_MULTIPLIER;
}

export function isDsparkActive(
  engine: Engine,
  useDSpark: boolean | undefined,
  draftModel: Model | null | undefined,
): boolean {
  return Boolean(useDSpark && engine.supports_dspark && draftModel);
}

export function dsparkSpeedupFor(
  engine: Engine,
  useDSpark: boolean | undefined,
  draftModel: Model | null | undefined,
): number {
  if (!isDsparkActive(engine, useDSpark, draftModel)) return 1;
  return engine.id === 'llama_cpp' ? DSPARK_SPEEDUP_LLAMA_CPP : DSPARK_SPEEDUP_DEFAULT;
}

export function dsparkWarning(
  engine: Engine,
  useDSpark: boolean | undefined,
  draftModel: Model | null | undefined,
  dict: Dict = ru,
): string | null {
  if (!useDSpark) return null;
  if (!engine.supports_dspark) {
    return dict.calc.dsparkUnsupported(engine.name);
  }
  if (!draftModel) {
    return dict.calc.dsparkNoDraft;
  }
  return null;
}

/**
 * §4.3. head_dim и n_kv_heads берутся из каталога (config.json), а не выводятся.
 * Гибридное attention: число KV-слоёв = model.kv_layers (слои с реальным KV),
 * по умолчанию n_layers. У linear-attention слоёв состояние рекуррентное и
 * с длиной контекста не растёт, поэтому в формулу они не входят.
 */
export function kvPerTokenGb(model: Model, quant: Quantization): number {
  const kvLayers = model.kv_layers ?? model.n_layers;
  return (2 * kvLayers * model.n_kv_heads * model.head_dim * quant.kv_bytes_per_elem) / 1e9;
}

/** §4.4. */
export function overheadGb(gpuCount: number, engine: Engine): number {
  return CUDA_CONTEXT_GB * gpuCount + engine.overhead_gb;
}

export function workspaceGb(vramTotalGb: number): number {
  return WORKSPACE_RATIO * Math.max(0, vramTotalGb);
}

export function interconnectOf(gpus: Gpu[]): Interconnect {
  if (gpus.length === 0) return 'pcie';
  if (gpus.every((gpu) => gpu.interconnect === 'unified' || gpu.unified_memory)) return 'unified';
  if (gpus.every((gpu) => gpu.nvlink || gpu.interconnect === 'nvlink')) return 'nvlink';
  if (gpus.every((gpu) => gpu.interconnect === 'infinity_fabric')) return 'infinity_fabric';
  return 'pcie';
}

export function ncclBufferGb(gpuCount: number, engine: Engine, interconnect: Interconnect): number {
  if (gpuCount <= 1 || !engine.supports_tp) return 0;
  return interconnect === 'nvlink' || interconnect === 'infinity_fabric' ? NCCL_NVLINK_GB : NCCL_PCIE_GB;
}

export interface MemoryInput {
  gpus: Gpu[];
  model: Model;
  quant: Quantization;
  engine: Engine;
  contextTokens: number;
  users: number;
  /** Профиль нагрузки; по умолчанию chat (старые вызовы без профиля). */
  profile?: Profile;
  /** Изображений в запросе (учитываются только для мультимодальных моделей). */
  images?: number;
  utilTarget?: number;
  useDSpark?: boolean;
  draftModel?: Model | null;
  /**
   * Доступная системная RAM пользователя (ГБ); undefined/0 — не указана.
   * Если задана, offload-размещение гейтится: выгруженные веса должны
   * помещаться в ramMinGb (см. offloadRamMinGb).
   */
  availableRamGb?: number;
}

export interface FullMemoryResult {
  gpuCount: number;
  contextTokens: number;
  users: number;
  utilTarget: number;
  vramPerGpuGb: number;
  vramPhysicalGb: number;
  vramTotalGb: number;
  weightsGb: number;
  draftWeightsGb: number;
  kvPerTokenGb: number;
  kvRequiredGb: number;
  overheadGb: number;
  workspaceGb: number;
  kvPoolGb: number;
  ncclBufferGb: number;
  perGpuFootprintGb: number;
  fitPerGpu: boolean;
  spareRatio: number;
  maxParallel: number;
  interconnect: Interconnect;
}

/** §4.1–4.6. Полное размещение в VRAM. */
export function computeFullMemory(input: MemoryInput): FullMemoryResult {
  const { gpus, model, quant, engine, users } = input;
  const gpuCount = gpus.length;
  const contextTokens = effectiveContext(model, input.contextTokens + imageContextTokens(model, input.images));
  // KV-кеш нужен всем профилям кроме embeddings и моделей-эмбеддингов.
  const kvEnabled = kvEnabledFor(input.profile, model);
  const utilTarget = utilTargetFor(engine, input.utilTarget);
  const vramPerGpuGb = gpuCount > 0 ? minGpuVramGb(gpus) : 0;
  const vramPhysicalGb = totalPhysicalVramGb(gpus);
  const vramTotalGb = vramPhysicalGb * utilTarget;
  const draftWeights = isDsparkActive(engine, input.useDSpark, input.draftModel) && input.draftModel
    ? dsparkDraftWeightsGb(input.draftModel, quant)
    : 0;
  const weights = weightsGb(model, quant) + draftWeights;
  const perToken = kvEnabled ? kvPerTokenGb(model, quant) : 0;
  const kvRequired = perToken * contextTokens * users;
  const overhead = overheadGb(gpuCount, engine);
  const workspace = workspaceGb(vramTotalGb);
  const kvPool = vramTotalGb - weights - overhead - workspace;
  const interconnect = interconnectOf(gpus);
  const nccl = ncclBufferGb(gpuCount, engine, interconnect);
  // kvPool зажимается нулём: при отрицательном kvPool (веса не помещаются) веса
  // сокращались бы с kvPool в сумме weights + kvPool, и perGpu переставал бы
  // зависеть от модели — fitPerGpu «пропускал» бы любую модель на любую карту
  // (проявлялось в профиле embeddings, где гейт kvPoolGb > 0 не применяется).
  const perGpu =
    gpuCount > 0
      ? weights / gpuCount + Math.max(0, kvPool) / gpuCount + CUDA_CONTEXT_GB + nccl
      : Infinity;
  const fitPerGpu = gpuCount > 0 && perGpu <= vramPerGpuGb + 1e-9;
  const spareRatio = vramTotalGb > 0 ? kvPool / vramTotalGb : 0;
  // Без KV-кеша параллелизм не ограничен памятью под KV: считаем пользователей.
  const maxParallel = !kvEnabled
    ? Math.max(1, users)
    : kvPool <= 0 || contextTokens <= 0
      ? 0
      : Math.floor(kvPool / (perToken * contextTokens));

  return {
    gpuCount,
    contextTokens,
    users,
    utilTarget,
    vramPerGpuGb,
    vramPhysicalGb,
    vramTotalGb,
    weightsGb: weights,
    draftWeightsGb: draftWeights,
    kvPerTokenGb: perToken,
    kvRequiredGb: kvRequired,
    overheadGb: overhead,
    workspaceGb: workspace,
    kvPoolGb: kvPool,
    ncclBufferGb: nccl,
    perGpuFootprintGb: perGpu,
    fitPerGpu,
    spareRatio,
    maxParallel,
    interconnect,
  };
}

export interface OffloadResult {
  supported: true;
  /** MoE: гранулярный offload routed-экспертов; dense-часть остаётся на GPU (§6). */
  moe: boolean;
  layerSizeGb: number;
  /** Слоёв, выгруженных в RAM; для MoE — слой-эквивалент (для сниппета запуска). */
  offloadedLayers: number;
  weightsOnGpuGb: number;
  weightsOffloadedGb: number;
  draftWeightsGb: number;
  /** Доля выгруженных весов от общего веса (display и скорость). */
  offloadRatio: number;
  /** MoE: доля выгруженных routed-экспертов от expert-веса; 0 для dense. */
  expertOffloadRatio: number;
  /** Порог проверки лимита offload: для MoE — expert-доля, иначе общая. */
  effectiveOffloadRatio: number;
  /** MoE: dense-часть весов + draft помещаются в VRAM; false → DENSE_OVERFLOW. */
  denseFits: boolean;
  /** MoE: dense-часть весов (attention, эмбеддинги), ГБ; 0 для dense-моделей. */
  denseWeightsGb: number;
  /** MoE: веса routed-экспертов, ГБ; 0 для dense-моделей. */
  expertWeightsGb: number;
  kvPerTokenGb: number;
  kvRequiredGb: number;
  kvPoolGb: number;
  maxParallel: number;
  perGpuFootprintGb: number;
  fitPerGpu: boolean;
  feasible: boolean;
  /** Указанная пользователем RAM не покрывает ramMinGb (при offloadRatio > 0). */
  ramInsufficient: boolean;
  speedPenalty: number;
  ramMinGb: number;
  vramUsedGb: number;
}

/**
 * Минимальная системная RAM под offload: выгруженные веса + KV + 6 ГБ
 * (ОС, драйверы, page cache) с коэффициентом 1.3 на фрагментацию.
 * Единая формула для ядра (гейт feasible) и платформенной рекомендации.
 */
export function offloadRamMinGb(weightsOffloadedGb: number, kvOffloadedGb = 0): number {
  return Math.max(weightsOffloadedGb + kvOffloadedGb + 6, 1.3 * weightsOffloadedGb);
}

/**
 * §4.11 + offload. Offload разрешён только движкам с offload_supported
 * (llama.cpp, Basalt, Strata). Dense-модели выгружаются целыми слоями;
 * MoE (§6) — гранулярно по routed-экспертам: dense-часть остаётся на GPU.
 */
export function computeOffloadMemory(input: MemoryInput): OffloadResult | null {
  const { gpus, model, quant, engine, users } = input;
  if (!engine.offload_supported || gpus.length === 0) return null;

  const contextTokens = effectiveContext(model, input.contextTokens + imageContextTokens(model, input.images));
  const kvEnabled = kvEnabledFor(input.profile, model);
  const utilTarget = utilTargetFor(engine, input.utilTarget);
  const gpuCount = gpus.length;
  const vramTotal = totalPhysicalVramGb(gpus) * utilTarget;
  const draftWeights = isDsparkActive(engine, input.useDSpark, input.draftModel) && input.draftModel
    ? dsparkDraftWeightsGb(input.draftModel, quant)
    : 0;
  const modelWeights = weightsGb(model, quant);
  const weights = modelWeights + draftWeights;
  const perToken = kvEnabled ? kvPerTokenGb(model, quant) : 0;
  const kvRequired = perToken * contextTokens * users;
  const overhead = overheadGb(gpuCount, engine);
  const workspace = workspaceGb(vramTotal);
  const nonWeight = overhead + workspace + kvRequired;
  const weightCapacity = Math.max(0, vramTotal - nonWeight);

  const layerSize = model.n_layers > 0 ? weights / model.n_layers : weights;

  // MoE: experts-тензоры, не помещающиеся в VRAM, уходят в RAM (llama.cpp
  // --n-cpu-moe/--cpu-moe, Basalt hybrid placement, Strata three-tier offload).
  const moe = model.moe;
  const expertFrac = moe ? model.expert_params_frac ?? MOE_DEFAULT_EXPERT_FRAC : 0;
  const expertWeights = moe ? expertFrac * modelWeights : 0;
  const denseWeights = moe ? modelWeights - expertWeights : weights;
  // Гейт «dense-часть помещается» имеет смысл только для MoE: у dense-моделей
  // offload и есть механизм размещения, поэтому для них denseFits всегда true.
  const denseFits = moe ? denseWeights + draftWeights <= weightCapacity + 1e-9 : true;

  let weightsOffloaded: number;
  let offloadedLayers: number;
  if (moe) {
    const expertCapacity = Math.max(0, weightCapacity - denseWeights - draftWeights);
    // Dense-часть не помещается — выгружаем все эксперты; вердикт всё равно
    // NO_FIT (причина DENSE_OVERFLOW).
    weightsOffloaded = denseFits
      ? Math.min(expertWeights, Math.max(0, expertWeights - expertCapacity))
      : expertWeights;
    // Слой-эквивалент нужен только для сниппета запуска (-ngl у llama.cpp).
    offloadedLayers =
      weightsOffloaded <= 1e-9 || layerSize <= 0
        ? 0
        : Math.min(model.n_layers, Math.round(weightsOffloaded / layerSize));
  } else {
    const rawOffload = Math.max(0, weights - weightCapacity);
    offloadedLayers =
      rawOffload <= 1e-9 || layerSize <= 0 ? 0 : Math.min(model.n_layers, Math.ceil(rawOffload / layerSize - 1e-9));
    weightsOffloaded = Math.min(weights, offloadedLayers * layerSize);
  }
  const weightsOnGpu = Math.max(0, weights - weightsOffloaded);
  const offloadRatio = weights > 0 ? weightsOffloaded / weights : 0;
  const expertOffloadRatio = moe && expertWeights > 0 ? weightsOffloaded / expertWeights : 0;
  const effectiveOffloadRatio = moe ? expertOffloadRatio : offloadRatio;

  const kvPool = vramTotal - weightsOnGpu - overhead - workspace;
  const maxParallel = !kvEnabled
    ? Math.max(1, users)
    : kvPool <= 0 || contextTokens <= 0
      ? 0
      : Math.floor(kvPool / (perToken * contextTokens));

  const interconnect = interconnectOf(gpus);
  const nccl = ncclBufferGb(gpuCount, engine, interconnect);
  const perGpu = weightsOnGpu / gpuCount + kvRequired / gpuCount + CUDA_CONTEXT_GB + nccl;
  const fitPerGpu = perGpu <= minGpuVramGb(gpus) + 1e-9;

  // ASSUMPTION: скорость при MoE-expert offload считается по общей доле выгруженных
  // весов — консервативно, т.к. на токен реально читаются только top-k экспертов.
  const speedPenalty = clamp(1 / (1 + OFFLOAD_SPEED_ALPHA * offloadRatio), 0.08, 1);
  const ramMin = offloadRamMinGb(weightsOffloaded);
  // Гейт по системной RAM: только когда offload реально происходит и RAM указана.
  const ramInsufficient =
    offloadRatio > 0 &&
    input.availableRamGb !== undefined &&
    input.availableRamGb > 0 &&
    ramMin > input.availableRamGb;
  const vramUsed = weightsOnGpu + kvRequired + overhead + workspace;
  const capOk = moe
    ? expertOffloadRatio <= MOE_EXPERT_OFFLOAD_MAX + 1e-9
    : offloadRatio <= MAX_OFFLOAD_RATIO;
  const feasible =
    denseFits &&
    capOk &&
    fitPerGpu &&
    maxParallel >= users &&
    (!kvEnabled || kvRequired > 0) &&
    vramUsed <= totalPhysicalVramGb(gpus) + 1e-9 &&
    !ramInsufficient;

  return {
    supported: true,
    moe,
    layerSizeGb: layerSize,
    offloadedLayers,
    weightsOnGpuGb: weightsOnGpu,
    weightsOffloadedGb: weightsOffloaded,
    draftWeightsGb: draftWeights,
    offloadRatio,
    expertOffloadRatio,
    effectiveOffloadRatio,
    denseFits,
    denseWeightsGb: denseWeights,
    expertWeightsGb: expertWeights,
    kvPerTokenGb: perToken,
    kvRequiredGb: kvRequired,
    kvPoolGb: kvPool,
    maxParallel,
    perGpuFootprintGb: perGpu,
    fitPerGpu,
    feasible,
    ramInsufficient,
    speedPenalty,
    ramMinGb: ramMin,
    vramUsedGb: vramUsed,
  };
}

export function tpFactor(gpuCount: number, engine: Engine, interconnect: Interconnect): number {
  if (gpuCount <= 1) return 1;
  if (interconnect === 'unified') return 1;
  // ASSUMPTION: llama.cpp layer-split не делает all-reduce и масштабируется лучше PCIe TP.
  if (!engine.supports_tp) return 0.85;
  return interconnect === 'nvlink' || interconnect === 'infinity_fabric' ? 0.65 : 0.35;
}

export function speedEfficiency(gpuCount: number, engine: Engine, interconnect: Interconnect): number {
  if (gpuCount <= 1 || interconnect === 'unified') return 0.55;
  if (!engine.supports_tp) return 0.55; // layer-split
  return interconnect === 'nvlink' || interconnect === 'infinity_fabric' ? 0.65 : 0.4;
}

export function batchEfficiencyFor(maxParallel: number, profile: Profile): number {
  const base = maxParallel <= 8 ? 0.85 : maxParallel <= 32 ? 0.6 : 0.45;
  // ASSUMPTION: профиль сдвигает эффективность батча в пределах ±10%.
  return clamp(base * PROFILE_SETTINGS[profile].batchMultiplier, 0.3, 1);
}

export interface SpeedInput {
  gpus: Gpu[];
  model: Model;
  quant: Quantization;
  engine: Engine;
  maxParallel: number;
  profile: Profile;
  offloadRatio?: number;
  useDSpark?: boolean;
  draftModel?: Model | null;
}

/** §4.7–4.9. Decode, memory-bandwidth-bound. */
export function estimateSpeed(input: SpeedInput): SpeedEstimate {
  const { gpus, model, quant, engine, maxParallel, profile } = input;
  const gpuCount = gpus.length;
  const interconnect = interconnectOf(gpus);
  const tp = tpFactor(gpuCount, engine, interconnect);
  const eff = speedEfficiency(gpuCount, engine, interconnect);
  const bwEffective = sum(gpus.map((gpu) => gpu.bandwidth_gbs)) * tp;
  // Для MoE скорость определяется активными параметрами, для dense active === total.
  const bytesActive = Math.max(1, model.params_active_b * quant.bytes_per_param * 1e9);
  const raw = (bwEffective * 1e9 * eff) / bytesActive;
  const offloadRatio = clamp(input.offloadRatio ?? 0, 0, 1);
  const penalty = clamp(1 / (1 + OFFLOAD_SPEED_ALPHA * offloadRatio), 0.08, 1);
  const dsparkSpeedup = dsparkSpeedupFor(engine, input.useDSpark, input.draftModel);
  const tokPerSeq = raw * penalty * dsparkSpeedup;
  const batchEfficiency = batchEfficiencyFor(maxParallel, profile);
  const total = tokPerSeq * Math.max(0, maxParallel) * batchEfficiency;

  return {
    tokPerSeq,
    tokPerSeqMin: tokPerSeq * 0.7,
    tokPerSeqMax: tokPerSeq * 1.3,
    totalTokS: total,
    batchEfficiency,
    offloadPenalty: penalty,
    bwEffectiveGbs: bwEffective,
    efficiency: eff,
    tpFactor: tp,
    dsparkSpeedup,
  };
}

/** §4.13. */
export function psuWatts(totalGpuTdp: number, cpuTdp: number): number {
  return Math.ceil((totalGpuTdp + cpuTdp + 150) * 1.3);
}

export function roundUpTo(value: number, steps: number[]): number {
  for (const step of steps) if (value <= step) return step;
  return steps[steps.length - 1] ?? value;
}

import { describe, expect, it } from 'vitest';
import { buildComparison } from '../src/calc/compare';
import { DEFAULT_COMPARE, DEFAULT_MODE_A, DEFAULT_MODE_B, MAX_COMPARE_CONFIGS, type CompareForm } from '../src/state/forms';
import { buildShareParams, readSeed } from '../src/state/query';
import { mergeSeed } from '../src/state/seed';
import { catalog } from './fixtures';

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

const compare: CompareForm = {
  context: 8192,
  users: 4,
  systemRamGb: '',
  profile: 'chat',
  configs: [
    { gpuId: 'rtx4090', gpuCount: 1, engineId: 'vllm', modelId: 'qwen3-8b', quantId: 'awq_4bit' },
    { gpuId: 'rtx3090', gpuCount: 2, engineId: 'vllm', modelId: 'qwen3-8b', quantId: 'awq_4bit' },
  ],
};

describe('режим сравнения конфигураций', () => {
  it('62. buildComparison: валидные строки — оценка, платформа, цена (GPU×N + обвязка)', () => {
    const rows = buildComparison(catalog, compare);
    expect(rows).toHaveLength(2);
    const [first, second] = rows;
    expect(first.invalid).toBe(false);
    expect(first.evaluation).not.toBeNull();
    expect(first.platform).not.toBeNull();
    expect(first.gpuName).toBe('GeForce RTX 4090');
    expect(first.gpuCount).toBe(1);
    expect(second.gpuCount).toBe(2);
    // Скорость и параллелизм посчитаны; цена = GPU×количество + обвязка платформы.
    expect(first.evaluation!.speed.tokPerSeq).toBeGreaterThan(0);
    expect(first.evaluation!.maxParallel).toBeGreaterThanOrEqual(1);
    const gpu4090 = catalog.gpus.find((gpu) => gpu.id === 'rtx4090')!;
    const gpu3090 = catalog.gpus.find((gpu) => gpu.id === 'rtx3090')!;
    expect(first.priceUsd).toBe(gpu4090.price_usd! * 1 + first.platform!.extraPriceUsd);
    expect(second.priceUsd).toBe(gpu3090.price_usd! * 2 + second.platform!.extraPriceUsd);
    // Две карты 3090 дают больше суммарной VRAM, чем одна 4090.
    expect(second.evaluation!.totalMemoryGb).toBeGreaterThan(first.evaluation!.totalMemoryGb);
  });

  it('63. buildComparison: неполные строки помечаются invalid; gpuCount зажимается в 1–8', () => {
    const rows = buildComparison(catalog, {
      ...compare,
      configs: [
        { gpuId: '', gpuCount: 1, engineId: 'vllm', modelId: 'qwen3-8b', quantId: 'awq_4bit' },
        { gpuId: 'rtx4090', gpuCount: 99, engineId: 'vllm', modelId: 'qwen3-8b', quantId: 'awq_4bit' },
      ],
    });
    expect(rows[0].invalid).toBe(true);
    expect(rows[0].evaluation).toBeNull();
    expect(rows[1].invalid).toBe(false);
    expect(rows[1].gpuCount).toBe(8);

    // Пустой контекст → все строки invalid.
    const noCtx = buildComparison(catalog, { ...compare, context: '' });
    expect(noCtx.every((row) => row.invalid)).toBe(true);
  });

  it('64. cmp-параметр: сериализация в ссылку и разбор readSeed; мусор → ignored', () => {
    const params = buildShareParams('c', DEFAULT_MODE_A, DEFAULT_MODE_B, 'en', compare);
    expect(params.get('mode')).toBe('c');
    expect(params.get('ctx')).toBe('8192');
    expect(params.get('u')).toBe('4');
    expect(params.get('profile')).toBe('chat');
    expect(params.get('cmp')).toBeTruthy();

    const seed = withWindow(`?${params.toString()}`, () => readSeed());
    expect(seed?.fromQuery).toBe(true);
    expect(seed?.mode).toBe('c');
    expect(seed?.c?.configs).toHaveLength(2);
    expect(seed?.c?.configs?.[0]).toEqual({ gpuId: 'rtx4090', gpuCount: 1, engineId: 'vllm', modelId: 'qwen3-8b', quantId: 'awq_4bit' });
    expect(seed?.c?.users).toBe(4);
    expect(seed?.ignored).toBe(false);

    // Невалидный cmp (не JSON) → ignored, mode не выводится из cmp.
    const bad = withWindow('?mode=c&cmp=not-json', () => readSeed());
    expect(bad?.ignored).toBe(true);
    expect(bad?.c).toBeUndefined();

    // cmp без mode → режим выводится в 'c'.
    const inferred = withWindow(`?cmp=${encodeURIComponent(params.get('cmp')!)}`, () => readSeed());
    expect(inferred?.mode).toBe('c');
    expect(inferred?.c?.configs).toHaveLength(2);
  });

  it('65. mergeSeed: конфигурации валидируются по каталогу; неизвестный GPU → ignored при activeMode c', () => {
    const seed = {
      mode: 'c' as const,
      c: {
        context: 4096,
        users: 2,
        profile: 'code' as const,
        configs: [
          { gpuId: 'rtx4090', gpuCount: 1, engineId: 'vllm', modelId: 'qwen3-8b', quantId: 'awq_4bit' },
          { gpuId: 'unknown-gpu', gpuCount: 1, engineId: 'vllm', modelId: 'qwen3-8b', quantId: 'awq_4bit' },
        ],
      },
      fromQuery: true,
      ignored: false,
    };
    const merged = mergeSeed(catalog, seed);
    expect(merged.mode).toBe('c');
    expect(merged.c.context).toBe(4096);
    expect(merged.c.users).toBe(2);
    expect(merged.c.profile).toBe('code');
    // Невалидная строка отброшена, валидная сохранена, ignored выставлен.
    expect(merged.c.configs).toHaveLength(1);
    expect(merged.c.configs[0].gpuId).toBe('rtx4090');
    expect(merged.ignored).toBe(true);

    // Все строки невалидны → дефолтные две конфигурации + ignored.
    const allBad = mergeSeed(catalog, {
      ...seed,
      c: { ...seed.c, configs: [{ gpuId: 'x', gpuCount: 1, engineId: 'y', modelId: 'z', quantId: 'w' }] },
    });
    expect(allBad.c.configs).toHaveLength(2);
    expect(allBad.ignored).toBe(true);
  });

  it('66. DEFAULT_COMPARE валиден для каталога; лимит MAX_COMPARE_CONFIGS = 3', () => {
    expect(MAX_COMPARE_CONFIGS).toBe(3);
    const rows = buildComparison(catalog, DEFAULT_COMPARE);
    expect(rows).toHaveLength(DEFAULT_COMPARE.configs.length);
    expect(rows.every((row) => !row.invalid)).toBe(true);
    for (const config of DEFAULT_COMPARE.configs) {
      expect(catalog.gpus.some((gpu) => gpu.id === config.gpuId)).toBe(true);
      expect(catalog.engines.some((engine) => engine.id === config.engineId)).toBe(true);
      expect(catalog.models.some((model) => model.id === config.modelId && !model.is_draft)).toBe(true);
      expect(catalog.quantizations.some((quant) => quant.id === config.quantId)).toBe(true);
    }
  });

  it('73. Режим C: cmp-параметр r (RAM) round-trip и гейт нехватки RAM в buildComparison', () => {
    const form: CompareForm = {
      context: 8192,
      users: 2,
      systemRamGb: 48,
      profile: 'chat',
      configs: [{ gpuId: 'rtx4090', gpuCount: 2, engineId: 'llama_cpp', modelId: 'llama-3.3-70b', quantId: 'q4_k_m' }],
    };

    // Share-link: systemRamGb сериализуется как cmp.r и разбирается обратно.
    const params = buildShareParams('c', DEFAULT_MODE_A, DEFAULT_MODE_B, 'ru', form);
    const cmpRaw = params.get('cmp');
    expect(cmpRaw).toBeTruthy();
    expect(JSON.parse(cmpRaw as string).r).toBe(48);
    const seed = withWindow(`?${params.toString()}`, () => readSeed());
    expect(seed?.c?.systemRamGb).toBe(48);

    // buildComparison: при достаточной RAM тот же сценарий, что FITS_WITH_RAM.
    const base = buildComparison(catalog, form)[0];
    expect(base.evaluation?.status).toBe('FITS_WITH_RAM');
    const ramMin = base.evaluation!.offload!.ramMinGb;

    // Нехватка RAM → NO_FIT + RAM_INSUFFICIENT.
    const low = buildComparison(catalog, { ...form, systemRamGb: ramMin - 1 })[0];
    expect(low.evaluation?.status).toBe('NO_FIT');
    expect(low.evaluation?.reason).toBe('RAM_INSUFFICIENT');
  });
});

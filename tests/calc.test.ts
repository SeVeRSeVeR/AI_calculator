import { describe, expect, it } from 'vitest';
import { computeFullMemory, kvPerTokenGb, MAX_OFFLOAD_RATIO, MOE_EXPERT_OFFLOAD_MAX, offloadRamMinGb } from '../src/calc/core';
import { evaluateCatalog, evaluateModel, multiGpuAdvice } from '../src/calc/fit';
import { recommendPlatform } from '../src/calc/platform';
import { catalog, engine, gpu, gpuList, model, quant } from './fixtures';

describe('расчётное ядро и режим A', () => {
  it('1. RTX 3060 12GB, 8K, 1 пользователь, Q4_K_M: 8B влезает, 70B — нет', () => {
    const evaluations = evaluateCatalog(catalog.models, {
      gpus: gpuList('rtx3060', 1),
      quant: quant('q4_k_m'),
      engine: engine('llama_cpp'),
      contextTokens: 8192,
      users: 1,
      profile: 'chat',
    });
    const small = evaluations.find((item) => item.model.id === 'llama-3.1-8b');
    const large = evaluations.find((item) => item.model.id === 'llama-3.3-70b');
    const medium = evaluations.find((item) => item.model.id === 'qwen3-14b');

    expect(small).toBeDefined();
    expect(small?.status).toBe('FITS_FULL');
    expect(small?.weightsInVramGb).toBeCloseTo(8.03 * 0.55 * 1.05, 2);
    expect(small?.kvGb).toBeCloseTo((2 * 32 * 8 * 128 * 2 * 8192) / 1e9, 2);
    expect(large?.status).toBe('NO_FIT');
    // 14B влезает только с небольшим offload — это ожидаемое поведение исправленных формул.
    expect(medium?.status).not.toBe('FITS_FULL');
  });

  it('2. 2×RTX 4090 без NVLink, 70B Q4, 8K, 2 пользователя: не FITS_FULL и предупреждение о PCIe TP', () => {
    const evaluation = evaluateModel({
      gpus: gpuList('rtx4090', 2),
      model: model('llama-3.3-70b'),
      quant: quant('q4_k_m'),
      engine: engine('llama_cpp'),
      contextTokens: 8192,
      users: 2,
      profile: 'chat',
    });
    const advice = multiGpuAdvice(gpuList('rtx4090', 2), engine('llama_cpp'));

    // При строгих формулах (1.5 ГБ CUDA context на карту + 5% workspace + 5% weights)
    // 70B Q4 не помещается в 2×24 ГБ полностью, но помещается с offload ~12%.
    // В ASSUMPTIONS.md зафиксировано расхождение с иллюстративным FITS_TIGHT из ТЗ.
    expect(evaluation.status).toBe('FITS_WITH_RAM');
    expect(evaluation.offloadRatio).toBeGreaterThan(0);
    expect(evaluation.offloadRatio).toBeLessThanOrEqual(0.5);
    expect(evaluation.perGpuFootprintGb).toBeLessThanOrEqual(24);
    expect(advice.interconnect).toBe('pcie');
    expect(advice.warning).toContain('PCIe');
  });

  it('3. 4×A100 80GB: 70B FP16 32K на 50 пользователей не обслуживает, FP8 8K — обслуживает', () => {
    const strict = evaluateModel({
      gpus: gpuList('a100_sxm', 4),
      model: model('llama-3.3-70b'),
      quant: quant('fp16'),
      engine: engine('vllm'),
      contextTokens: 32768,
      users: 50,
      profile: 'rag',
    });
    expect(strict.status).toBe('FITS_FULL');
    // KV-кеш 50 × 32K × FP16 физически не помещается в 320 ГБ вместе с весами.
    expect(strict.maxParallel).toBeLessThan(50);
    expect(strict.servesRequestedUsers).toBe(false);

    const realistic = evaluateModel({
      gpus: gpuList('a100_sxm', 4),
      model: model('llama-3.3-70b'),
      quant: quant('fp8'),
      engine: engine('vllm'),
      contextTokens: 8192,
      users: 50,
      profile: 'rag',
    });
    expect(realistic.status).toBe('FITS_FULL');
    expect(realistic.maxParallel).toBeGreaterThanOrEqual(50);
    expect(realistic.servesRequestedUsers).toBe(true);
  });

  it('4. RTX 3060 12GB, 8B FP16: NO_FIT, но рекомендация RAM/CPU непустая', () => {
    const evaluation = evaluateModel({
      gpus: gpuList('rtx3060', 1),
      model: model('llama-3.1-8b'),
      quant: quant('fp16'),
      engine: engine('vllm'),
      contextTokens: 8192,
      users: 1,
      profile: 'chat',
    });
    expect(evaluation.status).toBe('NO_FIT');

    const platform = recommendPlatform({
      gpus: gpuList('rtx3060', 1),
      cpus: catalog.cpus,
      weightsGb: evaluation.full.weightsGb,
      weightsOffloadedGb: evaluation.full.weightsGb,
      offloadRatio: 0.8,
    });
    expect(platform.ramGb).toBeGreaterThanOrEqual(32);
    expect(platform.cpu.name.length).toBeGreaterThan(3);
    expect(platform.psuW).toBeGreaterThanOrEqual(650);
    expect(platform.nvmeGb).toBeGreaterThanOrEqual(1024);
  });

  it('5. MoE: веса по params_total_b, скорость по params_active_b', () => {
    const evaluation = evaluateModel({
      gpus: gpuList('rtx4090', 2),
      model: model('qwen3-30b-a3b'),
      quant: quant('awq_4bit'),
      engine: engine('vllm'),
      contextTokens: 8192,
      users: 2,
      profile: 'chat',
    });
    expect(evaluation.model.params_total_b).toBe(30.5);
    expect(evaluation.model.params_active_b).toBe(3.3);
    expect(evaluation.full.weightsGb).toBeCloseTo(30.5 * 0.55 * 1.05, 2);
    expect(evaluation.speed.tokPerSeq).toBeGreaterThan(100);
    // Если бы использовался total, скорость была бы ~в 9 раз ниже.
    expect(evaluation.speed.tokPerSeq / 9).toBeLessThan(30);
  });

  it('10. Per-GPU проверка: 2×24GB, 70B Q4, 8K — footprint на карту, а не на 48 ГБ', () => {
    const full = computeFullMemory({
      gpus: gpuList('rtx4090', 2),
      model: model('llama-3.3-70b'),
      quant: quant('q4_k_m'),
      engine: engine('llama_cpp'),
      contextTokens: 8192,
      users: 2,
    });
    expect(full.vramPhysicalGb).toBe(48);
    expect(full.perGpuFootprintGb).toBeLessThanOrEqual(gpu('rtx4090').vram_gb);
    expect(full.perGpuFootprintGb).toBeGreaterThan(12);
    // Полное размещение при этом не проходит: KV-пул отрицательный.
    expect(full.kvPoolGb).toBeLessThan(0);
    expect(full.fitPerGpu).toBe(true);
  });

  it('11. DSpark: draft-модель в VRAM, ускорение 1.3×/1.5× и деградация fit на малой VRAM', () => {
    const llama = model('llama-3.1-8b');
    const draft = model('dspark-draft-llama-3.1-8b');
    const base = {
      gpus: gpuList('rtx4090', 1),
      model: llama,
      quant: quant('q4_k_m'),
      engine: engine('llama_cpp'),
      contextTokens: 8192,
      users: 1,
      profile: 'chat' as const,
    };

    const without = evaluateModel(base);
    const withDSpark = evaluateModel({ ...base, useDSpark: true, draftModel: draft });
    const expectedDraftGb = 0.5 * 0.55 * 1.05;

    expect(withDSpark.full.draftWeightsGb).toBeCloseTo(expectedDraftGb, 3);
    expect(withDSpark.full.weightsGb - without.full.weightsGb).toBeCloseTo(expectedDraftGb, 3);
    expect(withDSpark.speed.tokPerSeq / without.speed.tokPerSeq).toBeCloseTo(1.3, 3);
    expect(withDSpark.status).toBe(without.status);

    const vllmBase = {
      ...base,
      quant: quant('awq_4bit'),
      engine: engine('vllm'),
    };
    const vllmWithout = evaluateModel(vllmBase);
    const vllmWithDSpark = evaluateModel({ ...vllmBase, useDSpark: true, draftModel: draft });
    expect(vllmWithDSpark.speed.tokPerSeq / vllmWithout.speed.tokPerSeq).toBeCloseTo(1.5, 3);

    const tgiWithDSpark = evaluateModel({
      ...vllmBase,
      engine: engine('tgi'),
      useDSpark: true,
      draftModel: draft,
    });
    expect(tgiWithDSpark.speed.dsparkSpeedup).toBe(1);
    expect(tgiWithDSpark.dsparkWarning).toContain('не поддерживается');
    expect(tgiWithDSpark.full.draftWeightsGb).toBe(0);

    // 3060 12GB: умеренно большая draft-модель уводит конфигурацию в offload.
    const offloadEval = evaluateModel({
      gpus: gpuList('rtx3060', 1),
      model: llama,
      quant: quant('q4_k_m'),
      engine: engine('llama_cpp'),
      contextTokens: 8192,
      users: 1,
      profile: 'chat',
      useDSpark: true,
      draftModel: { ...draft, params_total_b: 8 },
    });
    expect(offloadEval.status).toBe('FITS_WITH_RAM');
    expect(offloadEval.weightsOffloadedGb).toBeGreaterThan(0);

    // Слишком большая draft-модель не помещается даже с offload.
    const noFitEval = evaluateModel({
      gpus: gpuList('rtx3060', 1),
      model: llama,
      quant: quant('q4_k_m'),
      engine: engine('llama_cpp'),
      contextTokens: 8192,
      users: 1,
      profile: 'chat',
      useDSpark: true,
      draftModel: { ...draft, params_total_b: 64 },
    });
    expect(noFitEval.status).toBe('NO_FIT');
    expect(noFitEval.reason).toBe('DSPARK_DRAFT_DOES_NOT_FIT');
  });

  it('12. Профиль embeddings: KV-кеш выключен, параллелизм = users', () => {
    const full = computeFullMemory({
      gpus: gpuList('rtx4090', 1),
      model: model('llama-3.1-8b'),
      quant: quant('q4_k_m'),
      engine: engine('vllm'),
      contextTokens: 8192,
      users: 5,
      profile: 'embeddings',
    });
    expect(full.kvPerTokenGb).toBe(0);
    expect(full.kvRequiredGb).toBe(0);
    expect(full.maxParallel).toBe(5);

    // Модели-эмбеддинги не требуют KV и при обычном профиле.
    const emb = computeFullMemory({
      gpus: gpuList('rtx4090', 1),
      model: model('qwen3-embedding-8b'),
      quant: quant('q4_k_m'),
      engine: engine('vllm'),
      contextTokens: 8192,
      users: 2,
      profile: 'chat',
    });
    expect(emb.kvRequiredGb).toBe(0);
  });

  it('13. VLM: vision-энкодер в весах, изображения добавляют токены в контекст', () => {
    const base = {
      gpus: gpuList('rtx4090', 1),
      quant: quant('q4_k_m'),
      engine: engine('vllm'),
      contextTokens: 8192,
      users: 1,
      profile: 'chat' as const,
    };
    const scout = model('llama-4-scout');
    const plain = computeFullMemory({
      ...base,
      model: { ...scout, modality: 'text', vision_encoder_gb: undefined },
    });
    const vlm = computeFullMemory({ ...base, model: scout });
    expect(vlm.weightsGb).toBeCloseTo(plain.weightsGb + (scout.vision_encoder_gb ?? 0), 6);

    const withImages = computeFullMemory({ ...base, model: scout, images: 4 });
    expect(withImages.kvRequiredGb).toBeCloseTo(vlm.kvRequiredGb * ((8192 + 4 * 1024) / 8192), 6);
  });

  it('70. Гейт по системной RAM: нехватка → NO_FIT/RAM_INSUFFICIENT, запас → как без ограничения', () => {
    const input = {
      gpus: gpuList('rtx4090', 2),
      model: model('llama-3.3-70b'),
      quant: quant('q4_k_m'),
      engine: engine('llama_cpp'),
      contextTokens: 8192,
      users: 2,
      profile: 'chat' as const,
    };
    // Базовый сценарий (тест 2): 70B Q4 на 2×24 ГБ помещается только с offload.
    const base = evaluateModel(input);
    expect(base.status).toBe('FITS_WITH_RAM');
    expect(base.offload).not.toBeNull();
    const ramMin = base.offload!.ramMinGb;
    expect(ramMin).toBeGreaterThan(0);

    // Ядро использует ту же формулу, что и экспортированный offloadRamMinGb.
    expect(ramMin).toBeCloseTo(offloadRamMinGb(base.offload!.weightsOffloadedGb), 6);
    // Без указания RAM offload не гейтится (обратная совместимость).
    expect(base.offload!.ramInsufficient).toBe(false);

    // RAM указана, но меньше требуемой → NO_FIT + RAM_INSUFFICIENT.
    const low = evaluateModel({ ...input, availableRamGb: ramMin - 1 });
    expect(low.status).toBe('NO_FIT');
    expect(low.reason).toBe('RAM_INSUFFICIENT');
    expect(low.offload!.ramInsufficient).toBe(true);

    // RAM с запасом → тот же статус, что и без ограничения.
    const high = evaluateModel({ ...input, availableRamGb: ramMin + 100 });
    expect(high.status).toBe('FITS_WITH_RAM');
    expect(high.offload!.ramInsufficient).toBe(false);

    // Единая формула: max(w + 6, 1.3 × w).
    expect(offloadRamMinGb(10)).toBeCloseTo(16, 6); // max(16, 13)
    expect(offloadRamMinGb(20)).toBeCloseTo(26, 6); // max(26, 26)
    expect(offloadRamMinGb(50)).toBeCloseTo(65, 6); // max(56, 65)
  });

  it('71. Платформа: рекомендованная RAM превышает указанную → предупреждение ramExceeds', () => {
    const input = {
      gpus: gpuList('rtx4090', 1),
      cpus: catalog.cpus,
      weightsGb: 40,
      weightsOffloadedGb: 20,
      offloadRatio: 0.5,
    };
    // ramRaw = max(20 + 6, 1.3 × 20) = 26 → округляется до 32 ГБ.
    const withoutLimit = recommendPlatform(input);
    expect(withoutLimit.ramGb).toBe(32);
    expect(withoutLimit.warnings.some((warning) => warning.includes('превышает указанную'))).toBe(false);

    const withLimit = recommendPlatform({ ...input, availableRamGb: 8 });
    expect(withLimit.ramGb).toBe(32);
    expect(withLimit.warnings.some((warning) => warning.includes('превышает указанную'))).toBe(true);

    // Достаточно RAM → предупреждения нет.
    const enough = recommendPlatform({ ...input, availableRamGb: 64 });
    expect(enough.warnings.some((warning) => warning.includes('превышает указанную'))).toBe(false);
  });

  it('74. Профиль embeddings: fitPerGpu зависит от весов — 70B не «влезает» в 12GB', () => {
    const base = {
      gpus: gpuList('rtx3060', 1),
      model: model('llama-3.3-70b'),
      quant: quant('q4_k_m'),
      engine: engine('llama_cpp'),
      contextTokens: 4096,
      users: 1,
      profile: 'embeddings' as const,
    };
    // До зажима max(0, kvPool) веса сокращались с kvPool: perGpu не зависел
    // от модели и embeddings-профиль «пропускал» 70B на RTX 3060 12GB.
    const evaluation = evaluateModel(base);
    expect(evaluation.status).toBe('NO_FIT');
    // Веса не помещаются в VRAM, а offload 40.8 → 7.8 ГБ = 81% > 50%.
    expect(evaluation.reason).toBe('OFFLOAD_TOO_LARGE');
    expect(evaluation.full.perGpuFootprintGb).toBeGreaterThan(gpu('rtx3060').vram_gb);

    // GPU-only движок: offload недоступен → PER_GPU_OVERFLOW.
    const gpuOnly = evaluateModel({ ...base, engine: engine('vllm') });
    expect(gpuOnly.status).toBe('NO_FIT');
    expect(gpuOnly.reason).toBe('PER_GPU_OVERFLOW');

    // Малая эмбеддинг-модель по-прежнему помещается: «да»-случай не сломан.
    const small = evaluateModel({ ...base, model: model('qwen3-embedding-8b') });
    expect(small.status).toBe('FITS_FULL');
  });

  it('76. kv_layers: гибридное attention считает KV только по full-attention слоям', () => {
    const qwen4 = model('qwen4_35b_a3b');
    const nvfp4 = quant('nvfp4');
    // qwen4exp: 30 слоёв linear attention (рекуррентное состояние) + 10 full-attention.
    expect(qwen4.kv_layers).toBe(10);
    expect(kvPerTokenGb(qwen4, nvfp4)).toBeCloseTo((2 * 10 * 2 * 256 * 2) / 1e9, 12);
    // Модель без kv_layers: формула по всем слоям (регрессия).
    const dense = model('llama-3.3-70b');
    expect(dense.kv_layers).toBeUndefined();
    const denseQuant = quant('q4_k_m');
    expect(kvPerTokenGb(dense, denseQuant)).toBeCloseTo(
      (2 * dense.n_layers * dense.n_kv_heads * dense.head_dim * denseQuant.kv_bytes_per_elem) / 1e9,
      12,
    );
    // Сквозная проверка: KV @ 262144 для Qwen4 ≈ 5.4 ГБ вместо 21.5 ГБ по старой формуле на 40 слоёв.
    expect(
      evaluateModel({
        gpus: gpuList('rtx5090', 1),
        model: qwen4,
        quant: nvfp4,
        engine: engine('vllm'),
        contextTokens: 262144,
        users: 1,
        profile: 'chat' as const,
      }).full.kvRequiredGb,
    ).toBeCloseTo((2 * 10 * 2 * 256 * 2 * 262144) / 1e9, 6);
  });

  it('77. MoE: experts выгружаются в RAM гранулярно — Qwen4 35B A3B на RTX 5070 Ti + Basalt', () => {
    const base = {
      gpus: gpuList('rtx5070ti', 1),
      model: model('qwen4_35b_a3b'),
      quant: quant('nvfp4'),
      engine: engine('basalt'),
      contextTokens: 262144,
      users: 1,
      profile: 'code' as const,
      availableRamGb: 64,
    };
    // Веса 20.6 ГБ не помещаются в 14.4 ГБ бюджета, но dense-часть (9%) на GPU,
    // а routed-эксперты уходят в RAM — конфигурация рабочая (FITS_WITH_RAM).
    const evaluation = evaluateModel(base);
    expect(evaluation.status).toBe('FITS_WITH_RAM');
    expect(evaluation.reason).toBe('OK');
    const offload = evaluation.offload!;
    expect(offload.moe).toBe(true);
    expect(offload.denseFits).toBe(true);
    expect(offload.expertWeightsGb).toBeCloseTo(0.91 * 35 * 0.56 * 1.05, 6);
    // Лимит MoE — по experts-весам (≤ 90%), а не по общей доле весов.
    expect(offload.expertOffloadRatio).toBeGreaterThan(0.7);
    expect(offload.expertOffloadRatio).toBeLessThanOrEqual(MOE_EXPERT_OFFLOAD_MAX);
    // Общая доля выгруженных весов при этом выше dense-лимита 50%.
    expect(offload.offloadRatio).toBeGreaterThan(MAX_OFFLOAD_RATIO);
    expect(offload.ramInsufficient).toBe(false);

    // Лимит experts превышен: тот же модель на RTX 3060 + llama.cpp + 262K.
    const tight = evaluateModel({ ...base, gpus: gpuList('rtx3060', 1), engine: engine('llama_cpp') });
    expect(tight.status).toBe('NO_FIT');
    expect(tight.reason).toBe('OFFLOAD_TOO_LARGE');

    // DENSE_OVERFLOW: dense-часть 235B MoE не помещается даже при полной выгрузке experts.
    const denseOverflow = evaluateModel({
      gpus: gpuList('rtx3060', 1),
      model: model('qwen3-235b-a22b'),
      quant: quant('q4_k_m'),
      engine: engine('llama_cpp'),
      contextTokens: 4096,
      users: 1,
      profile: 'chat' as const,
      availableRamGb: 64,
    });
    expect(denseOverflow.status).toBe('NO_FIT');
    expect(denseOverflow.reason).toBe('DENSE_OVERFLOW');
  });
});

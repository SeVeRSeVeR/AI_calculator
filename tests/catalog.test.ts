import { describe, expect, it } from 'vitest';
import { defaultQuantForEngine, engineForQuant } from '../src/data/loader';
import { DEFAULT_MODE_A } from '../src/state/forms';
import { validateModeA } from '../src/state/validation';
import { catalog } from './fixtures';

describe('каталог', () => {
  it('для всех MoE-моделей params_total_b > params_active_b', () => {
    const moeModels = catalog.models.filter((item) => item.moe);
    expect(moeModels.length).toBeGreaterThan(0);
    for (const item of moeModels) {
      expect(item.params_total_b, `${item.id}: total должно быть больше active`).toBeGreaterThan(
        item.params_active_b,
      );
    }
  });

  it('быстрые контексты, включая 1,05M, проходят валидацию режима A', () => {
    const base = { ...DEFAULT_MODE_A, gpuId: 'rtx4090' };
    for (const context of [4096, 8192, 32768, 131072, 1048576]) {
      expect(validateModeA({ ...base, context }, catalog).errors.context, `context=${context}`).toBeUndefined();
    }
  });

  it('все новые GPU имеют корректные флаги платформы', () => {
    for (const id of ['rtx_pro_5000_bw_48', 'rtx_pro_5000_bw_72', 'rtx_pro_6000_bw_ws', 'rtx_pro_6000_bw_maxq', 'rtx5090', 'rtx5080', 'rtx5070ti', 'rtx_5060_ti_16', 'amd_r9700_pro', 'intel_arc_pro_b70']) {
      const gpu = catalog.gpus.find((item) => item.id === id);
      expect(gpu, `GPU ${id}`).toBeTruthy();
      expect(gpu!.unified_memory).toBe(false);
      expect(gpu!.bandwidth_source).toBe('official');
    }
    expect(catalog.gpus.find((item) => item.id === 'amd_r9700_pro')!.rocm_support).toBe(true);
    expect(catalog.gpus.find((item) => item.id === 'intel_arc_pro_b70')!.xpu_support).toBe(true);
  });

  it('DSpark: движки размечены, draft-модели ссылаются на существующие цели', () => {
    const flags = Object.fromEntries(catalog.engines.map((item) => [item.id, item.supports_dspark]));
    expect(flags).toEqual({
      vllm: true,
      llama_cpp: true,
      tgi: false,
      sglang: true,
      basalt: true,
      strata: false,
    });

    const drafts = catalog.models.filter((item) => item.is_draft);
    expect(drafts.length).toBeGreaterThanOrEqual(4);
    const targetIds = new Set(catalog.models.filter((item) => !item.is_draft).map((item) => item.id));
    for (const draft of drafts) {
      expect(draft.dspark_target_models?.length ?? 0).toBeGreaterThan(0);
      for (const target of draft.dspark_target_models ?? []) {
        expect(targetIds.has(target), `${draft.id} -> ${target}`).toBe(true);
      }
    }
  });

  it('Basalt: гибридный движок с семейством nvfp4 маппится корректно', () => {
    const basalt = catalog.engines.find((item) => item.id === 'basalt');
    expect(basalt).toBeTruthy();
    expect(basalt!.gpu_only).toBe(false);
    expect(basalt!.offload_supported).toBe(true);
    expect(basalt!.supports_tp).toBe(true);
    expect(basalt!.quant_family).toBe('nvfp4');
    expect(basalt!.requires_arch).toBe('blackwell');

    const nvfp4Quants = catalog.quantizations.filter((item) => item.family === 'nvfp4');
    expect(nvfp4Quants.map((item) => item.id).sort()).toEqual(['mxfp4', 'nvfp4']);
    for (const quant of nvfp4Quants) {
      expect(engineForQuant(catalog, quant.id).id).toBe('basalt');
      expect(defaultQuantForEngine(catalog, 'basalt').id).toBe('nvfp4');
    }

    //GGUF-ветка не должна ломаться после добавления nvfp4.
    expect(engineForQuant(catalog, 'q4_k_m').id).toBe('llama_cpp');
    expect(engineForQuant(catalog, 'awq_4bit').id).toBe('vllm');
    expect(defaultQuantForEngine(catalog, 'llama_cpp').id).toBe('q4_k_m');
    expect(defaultQuantForEngine(catalog, 'vllm').id).toBe('awq_4bit');
  });

  it('Strata: MoE-движок семейства gguf с offload в RAM, без requires_arch и DSpark', () => {
    const strata = catalog.engines.find((item) => item.id === 'strata');
    expect(strata).toBeTruthy();
    expect(strata!.gpu_only).toBe(false);
    expect(strata!.offload_supported).toBe(true);
    expect(strata!.supports_tp).toBe(true);
    expect(strata!.quant_family).toBe('gguf');
    expect(strata!.requires_arch).toBeUndefined();
    expect(strata!.supports_dspark).toBe(false);
    expect(strata!.notes_en).toBeTruthy();
    // Дефолтный квант gguf-движка — q4_k_m; основной gguf-движок остаётся llama.cpp.
    expect(defaultQuantForEngine(catalog, 'strata').id).toBe('q4_k_m');
    expect(engineForQuant(catalog, 'q4_k_m').id).toBe('llama_cpp');
  });

  it('каталог без дублей id и со свежей версией', () => {
    for (const list of [catalog.gpus, catalog.models, catalog.quantizations, catalog.engines, catalog.cpus]) {
      const ids = list.map((item) => item.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
    // Нормализация id: rtx_pro_6000_blackwell и его дубли удалены.
    expect(catalog.gpus.some((item) => item.id === 'rtx_pro_6000_blackwell')).toBe(false);
    expect(catalog.models.some((item) => item.id === 'deepseek_v4_flash')).toBe(false);
    expect(catalog.models.some((item) => item.id === 'gpt_oss_120b')).toBe(false);
    expect(catalog.models.some((item) => item.id === 'llama_4_maverick')).toBe(false);
    // Ampere не имеет FP8.
    expect(catalog.gpus.find((item) => item.id === 'rtx_3070_ti')!.fp8_tensor_cores).toBe(false);
    // RTX PRO 6000 — prosumer-карты.
    for (const id of ['rtx_pro_6000_bw_ws', 'rtx_pro_6000_bw_maxq']) {
      expect(catalog.gpus.find((item) => item.id === id)!.class).toBe('prosumer');
    }
    // Новые модели 2026 присутствуют.
    expect(catalog.models.some((item) => item.id === 'qwen4_35b_a3b')).toBe(true);
    expect(catalog.models.some((item) => item.id === 'gemma_4_26b_a4b')).toBe(true);
  });

  it('у всех GPU указана архитектура; Blackwell-карты размечены верно', () => {
    const knownArch = new Set(['ampere', 'ada', 'hopper', 'blackwell', 'rdna3', 'rdna4', 'cdna3', 'cdna4', 'apple_silicon', 'battlemage']);
    for (const item of catalog.gpus) {
      expect(item.arch, `GPU ${item.id}: arch обязателен`).toBeTruthy();
      expect(knownArch.has(item.arch!), `GPU ${item.id}: неизвестная архитектура ${item.arch}`).toBe(true);
    }
    // Ожидаемое множество Blackwell: RTX 50-серия, RTX PRO Blackwell, B200/B300, DGX Spark (GB10).
    const blackwell = catalog.gpus.filter((item) => item.arch === 'blackwell').map((item) => item.id);
    for (const id of ['rtx5090', 'rtx5080', 'rtx5070ti', 'rtx5070', 'rtx_5060_ti_16', 'b200_sxm', 'b300_sxm', 'dgx_spark', 'rtx_pro_5000_bw_48', 'rtx_pro_5000_bw_72', 'rtx_pro_6000_bw_ws', 'rtx_pro_6000_bw_maxq']) {
      expect(blackwell, `карта ${id} должна быть Blackwell`).toContain(id);
    }
    // Hopper и Ampere не должны попадать в Blackwell.
    expect(blackwell).not.toContain('h100_sxm');
    expect(blackwell).not.toContain('a100_sxm');
    // семейства GigaChat 3/4 присутствуют в каталоге.
    expect(catalog.models.some((item) => item.family === 'GigaChat 3')).toBe(true);
    expect(catalog.models.some((item) => item.family === 'GigaChat 4')).toBe(true);
  });

  it('GPU отсортированы по мощности (sort_rank) и имеют единый формат имён', () => {
    for (const className of ['consumer', 'prosumer', 'datacenter'] as const) {
      const gpus = catalog.gpus.filter((item) => item.class === className);
      const ranks = gpus.map((item) => item.sort_rank);
      // sort_rank обязателен у каждой карты и образует перестановку 1..N внутри класса.
      expect(ranks.every((rank) => typeof rank === 'number' && rank >= 1), `class ${className}`).toBe(true);
      expect(new Set(ranks).size).toBe(gpus.length);
      expect([...ranks].sort((a, b) => (a as number) - (b as number))).toEqual(
        Array.from({ length: gpus.length }, (_, i) => i + 1),
      );
    }
    // Единый вид имён NVIDIA consumer-карт: с префиксом GeForce.
    for (const gpu of catalog.gpus.filter((item) => item.class === 'consumer' && item.vendor === 'NVIDIA')) {
      expect(gpu.name.startsWith('GeForce'), gpu.name).toBe(true);
    }
  });
});

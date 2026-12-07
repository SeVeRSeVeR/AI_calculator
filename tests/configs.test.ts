import { describe, expect, it } from 'vitest';
import { buildConfigurations } from '../src/calc/configs';
import { catalog, model, quant } from './fixtures';

describe('режим B: три конфигурации', () => {
  it('6. 8B Q4, 4K, 5 пользователей — три различимые конфигурации', () => {
    const result = buildConfigurations({
      catalog,
      model: model('llama-3.1-8b'),
      quant: quant('q4_k_m'),
      contextTokens: 4096,
      users: 5,
      targetToks: 15,
      profile: 'chat',
    });
    expect(result.status).toBe('OK');
    expect(result.min).not.toBeNull();
    expect(result.optimal).not.toBeNull();
    expect(result.max).not.toBeNull();
    expect(result.maxEqualsOptimal).toBe(false);
    expect(`${result.min?.gpu.id}-${result.min?.gpuCount}`).not.toBe(`${result.optimal?.gpu.id}-${result.optimal?.gpuCount}`);
    expect(result.optimal!.physicalVramGb).toBeGreaterThanOrEqual(result.min!.physicalVramGb);
    expect(result.max!.physicalVramGb).toBeGreaterThanOrEqual(result.optimal!.physicalVramGb);
    expect(result.optimal!.weightsOffloadedGb).toBe(0);
    expect(result.optimal!.maxParallel).toBeGreaterThanOrEqual(5);
    expect(result.optimal!.speed.tokPerSeq).toBeGreaterThanOrEqual(15);
    expect(result.min!.offloadRatio).toBeLessThanOrEqual(0.4);
  });

  it('7. 70B FP16, 128K, 100 пользователей — IMPOSSIBLE с рекомендациями', () => {
    const result = buildConfigurations({
      catalog,
      model: model('llama-3.3-70b'),
      quant: quant('fp16'),
      contextTokens: 131072,
      users: 100,
      targetToks: 15,
      profile: 'rag',
    });
    expect(result.status).toBe('IMPOSSIBLE');
    expect(result.optimal).toBeNull();
    expect(result.reason).toBeTruthy();
    expect(result.recommendations.length).toBeGreaterThan(0);
    expect(result.recommendations.some((item) => item.kind === 'context')).toBe(true);
    expect(result.recommendations.some((item) => item.kind === 'quant')).toBe(true);
  });

  it('8. MAX не требуется, когда каталог исчерпан: гигантская MoE, 4K, 1300 пользователей', () => {
    const result = buildConfigurations({
      catalog,
      model: model('deepseek-v4-pro'),
      quant: quant('q4_k_m'),
      contextTokens: 4096,
      users: 1300,
      targetToks: 15,
      profile: 'batch',
    });
    expect(result.status).toBe('OK');
    expect(result.optimal).not.toBeNull();
    expect(result.max).toBeNull();
    expect(result.maxEqualsOptimal).toBe(true);
    expect(result.optimal!.maxParallel).toBeGreaterThanOrEqual(1000);
    // Инвариант RAM: OPTIMAL не ниже offload-MIN.
    if (result.min) {
      expect(result.optimal!.platform.ramGb).toBeGreaterThanOrEqual(result.min.platform.ramGb);
      expect(result.optimal!.physicalVramGb).toBeGreaterThanOrEqual(result.min.physicalVramGb);
    }
  });

  it('8b. Новые 288-ГБ карты (MI350X/B300) дают MAX крупнее OPTIMAL', () => {
    const result = buildConfigurations({
      catalog,
      model: model('deepseek-v4-pro'),
      quant: quant('q4_k_m'),
      contextTokens: 4096,
      users: 1000,
      targetToks: 15,
      profile: 'batch',
    });
    expect(result.status).toBe('OK');
    expect(result.optimal).not.toBeNull();
    expect(result.max).not.toBeNull();
    expect(result.maxEqualsOptimal).toBe(false);
    expect(result.max!.physicalVramGb).toBeGreaterThanOrEqual(result.optimal!.physicalVramGb);
    expect(result.max!.maxParallel).toBeGreaterThanOrEqual(result.optimal!.maxParallel);
    expect(['mi350x', 'b300_sxm']).toContain(result.max!.gpu.id);
  });

  it('9. Basalt (nvfp4): все конфигурации Mode B только на Blackwell-картах', () => {
    const result = buildConfigurations({
      catalog,
      model: model('qwen4_35b_a3b'),
      quant: quant('nvfp4'),
      contextTokens: 8192,
      users: 4,
      targetToks: 15,
      profile: 'chat',
    });
    expect(result.status).toBe('OK');
    expect(result.engine.id).toBe('basalt');
    for (const config of [result.min, result.optimal, result.max]) {
      if (!config) continue;
      expect(config.gpu.arch, `GPU ${config.gpu.id} должна быть Blackwell`).toBe('blackwell');
    }
  });

  it('10. Профиль embeddings: speed-гейт отключён — подбор проходит при недостижимом целевом темпе', () => {
    const base = {
      catalog,
      model: model('qwen3-embedding-8b'),
      quant: quant('q4_k_m'),
      contextTokens: 8192,
      users: 2,
      targetToks: 10000,
    };
    // Целевой темп 10000 tok/s недостижим ни на одной карте: с включённым
    // гейтом (профиль chat) подбор был бы IMPOSSIBLE, с выключенным (embeddings) — OK.
    const embeddings = buildConfigurations({ ...base, profile: 'embeddings' });
    expect(embeddings.status).toBe('OK');
    expect(embeddings.min).not.toBeNull();
    expect(embeddings.min!.kvGb).toBe(0);
    expect(embeddings.min!.maxParallel).toBeGreaterThanOrEqual(2);

    const chat = buildConfigurations({ ...base, profile: 'chat' });
    expect(chat.status).toBe('IMPOSSIBLE');
  });
});

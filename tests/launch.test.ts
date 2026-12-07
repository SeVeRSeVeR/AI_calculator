import { describe, expect, it } from 'vitest';
import { buildLaunchSnippets, hfModelId, type LaunchComments, type LaunchRequest } from '../src/calc/launch';
import { dictionaries } from '../src/i18n/index';
import { catalog, model, quant } from './fixtures';

const comments: LaunchComments = dictionaries.ru.launch.comments;

function req(overrides: Partial<LaunchRequest> = {}): LaunchRequest {
  return {
    model: model('llama-3.1-8b'),
    quant: quant('q4_k_m'),
    quantizations: catalog.quantizations,
    engines: catalog.engines,
    engineId: 'llama_cpp',
    gpuCount: 1,
    contextTokens: 8192,
    users: 4,
    utilTarget: 0.95,
    offloadedLayers: 0,
    useDSpark: false,
    draftModel: null,
    ...overrides,
  };
}

function snippetOf(engineId: string): string {
  const found = buildLaunchSnippets(req(), comments).find((item) => item.engineId === engineId);
  expect(found, `сниппет ${engineId} отсутствует`).toBeDefined();
  return found!.code;
}

describe('генерация конфигов запуска', () => {
  it('54. hfModelId: HF-ссылка geometry_source → org/repo; не-HF → id каталога', () => {
    expect(hfModelId(model('llama-3.1-8b'))).toBe('meta-llama/Llama-3.1-8B-Instruct');
    expect(hfModelId(model('qwen3-8b'))).toBe('Qwen/Qwen3-8B');
    // geometry_source не-HF (github.com) — фолбэк на id из каталога.
    expect(hfModelId(model('dspark-draft-qwen3-8b'))).toBe('dspark-draft-qwen3-8b');
  });

  it('55. buildLaunchSnippets: все 6 движков, активный первым, lang у basalt — yaml', () => {
    const snippets = buildLaunchSnippets(req({ engineId: 'sglang' }), comments);
    expect(snippets.map((item) => item.engineId)).toEqual([
      'sglang',
      'vllm',
      'llama_cpp',
      'tgi',
      'basalt',
      'strata',
    ]);
    expect(snippets.filter((item) => item.active)).toHaveLength(1);
    expect(snippets.find((item) => item.engineId === 'basalt')!.lang).toBe('yaml');
    expect(snippets.find((item) => item.engineId === 'vllm')!.lang).toBe('bash');
  });

  it('56. vLLM: контекст, util, TP только при нескольких GPU, --quantization для AWQ', () => {
    const single = snippetOf('vllm');
    expect(single).toContain('--max-model-len 8192');
    expect(single).toContain('--gpu-memory-utilization 0.95');
    expect(single).not.toContain('--tensor-parallel-size');
    // Квант q4_k_m (gguf) не подходит семейству vLLM → фолбэк на awq_4bit.
    expect(single).toContain('--quantization awq');

    const multi = buildLaunchSnippets(req({ engineId: 'vllm', gpuCount: 2 }), comments).find(
      (item) => item.engineId === 'vllm',
    )!.code;
    expect(multi).toContain('--tensor-parallel-size 2');

    const awq = buildLaunchSnippets(req({ engineId: 'vllm', quant: quant('awq_4bit') }), comments).find(
      (item) => item.engineId === 'vllm',
    )!.code;
    expect(awq).toContain('--quantization awq');
  });

  it('57. llama.cpp: -ngl с учётом offload, -np, -c, -md при DSpark', () => {
    const plain = snippetOf('llama_cpp');
    // llama-3.1-8b: 32 слоя; без offload все слои на GPU.
    expect(plain).toContain('-ngl 32');
    expect(plain).toContain('-c 8192');
    expect(plain).toContain('-np 4');
    expect(plain).toContain('-m llama-3.1-8b-Q4_K_M.gguf');
    expect(plain).not.toContain('-md');

    const offload = buildLaunchSnippets(req({ offloadedLayers: 8 }), comments).find(
      (item) => item.engineId === 'llama_cpp',
    )!.code;
    expect(offload).toContain('-ngl 24');
    expect(offload).toContain(comments.llamaOffload(8, 32));

    const draft = model('dspark-draft-llama-3.1-8b');
    const dspark = buildLaunchSnippets(req({ useDSpark: true, draftModel: draft }), comments).find(
      (item) => item.engineId === 'llama_cpp',
    )!.code;
    expect(dspark).toContain('-md dspark-draft-llama-3.1-8b-Q4_K_M.gguf');
  });

  it('58. SGLang: контекст, mem-fraction, --tp при нескольких GPU', () => {
    const single = snippetOf('sglang');
    expect(single).toContain('--context-length 8192');
    expect(single).toContain('--mem-fraction-static 0.95');
    expect(single).not.toContain('--tp 2');

    const multi = buildLaunchSnippets(req({ engineId: 'sglang', gpuCount: 2 }), comments).find(
      (item) => item.engineId === 'sglang',
    )!.code;
    expect(multi).toContain('--tp 2');
  });

  it('59. TGI: docker-образ, --model-id, --num-shard при TP, --quantize для GPTQ', () => {
    const plain = snippetOf('tgi');
    expect(plain).toContain('ghcr.io/huggingface/text-generation-inference');
    expect(plain).toContain('--model-id meta-llama/Llama-3.1-8B-Instruct');
    expect(plain).not.toContain('--num-shard');

    const shard = buildLaunchSnippets(req({ engineId: 'tgi', gpuCount: 4 }), comments).find(
      (item) => item.engineId === 'tgi',
    )!.code;
    expect(shard).toContain('--num-shard 4');

    const gptq = buildLaunchSnippets(req({ engineId: 'tgi', quant: quant('gptq_4bit') }), comments).find(
      (item) => item.engineId === 'tgi',
    )!.code;
    expect(gptq).toContain('--quantize');
  });

  it('60. Basalt: YAML version 2, max-context, gpu-mode при нескольких GPU, предупреждение о паке', () => {
    const plain = snippetOf('basalt');
    expect(plain).toContain('version: 2');
    expect(plain).toContain('max-context: 8192');
    expect(plain).not.toContain('gpu-mode');
    // Квант Q4_K_M не является паком Basalt → предупреждение в конфиге.
    expect(plain).toContain(comments.basaltQuantWarn);

    const multi = buildLaunchSnippets(req({ engineId: 'basalt', gpuCount: 2, quant: quant('nvfp4') }), comments).find(
      (item) => item.engineId === 'basalt',
    )!.code;
    expect(multi).toContain('gpu-mode: peer');
    expect(multi).toContain('quant: nvfp4');
  });

  it('61. Комментарии сниппетов локализованы: EN-словарь даёт английские заголовки', () => {
    const enComments = dictionaries.en.launch.comments;
    const code = buildLaunchSnippets(req({ engineId: 'vllm' }), enComments).find(
      (item) => item.engineId === 'vllm',
    )!.code;
    expect(code).toContain('OpenAI-compatible API server');
    expect(code).not.toContain('OpenAI-совместимый');
  });

  it('75. Strata: strata launch с --model-path GGUF, --parallel, --gpu при нескольких картах', () => {
    const plain = snippetOf('strata');
    // Стиль bashCommand: бинарник + аргументы переносными строками (как у vllm serve).
    expect(plain).toContain('strata');
    expect(plain).toContain('launch');
    expect(plain).toContain('--model-path llama-3.1-8b-Q4_K_M.gguf');
    expect(plain).toContain('--parallel 4');
    expect(plain).toContain('--yes');
    expect(plain).toContain('--no-tui');
    expect(plain).toContain(comments.strataHeader);
    // Одна карта — флага --gpu нет.
    expect(plain).not.toContain('--gpu');

    // Две карты: --gpu 0,1 + комментарий; DSpark — предупреждение в комменте.
    const multi = buildLaunchSnippets(
      req({ engineId: 'strata', gpuCount: 2, useDSpark: true }),
      comments,
    ).find((item) => item.engineId === 'strata')!.code;
    expect(multi).toContain('--gpu 0,1');
    expect(multi).toContain(comments.strataMultiGpu);
    expect(multi).toContain(comments.strataNoDspark);
  });
});
import type { Engine, Model, Quantization } from '../data/types';
import { isDsparkActive } from './core';

/**
 * Генерация типовых команд запуска для движков каталога.
 * Все функции чистые: на вход — параметры из расчёта и комментарии словаря,
 * на выход — текст конфига. Флаги совпадают с таблицами «флаг → поле калькулятора»
 * из раздела помощи «Как развернуть» (src/content/help).
 */

export interface LaunchRequest {
  model: Model;
  quant: Quantization;
  /** Все квантизации каталога — для подбора кванта под семейство движка. */
  quantizations: Quantization[];
  /** Все движки каталога — для каждого генерируется свой сниппет. */
  engines: Engine[];
  /** Движок, выбранный в калькуляторе: его вкладка открывается первой. */
  engineId: string;
  gpuCount: number;
  contextTokens: number;
  users: number;
  utilTarget: number;
  /** Слоёв, выгруженных в RAM (0 — без offload). Используется для -ngl у llama.cpp. */
  offloadedLayers: number;
  useDSpark: boolean;
  draftModel: Model | null;
}

/** Комментарии внутри генерируемого кода (локализуются словарём). */
export interface LaunchComments {
  vllmHeader: string;
  vllmNoTp: string;
  llamaHeader: string;
  llamaOffload: (offloaded: number, total: number) => string;
  llamaPath: string;
  tgiHeader: string;
  tgiNoDspark: string;
  tgiNote: string;
  sglangHeader: string;
  basaltHeader: string;
  basaltQuantWarn: string;
  basaltGpuMode: string;
  basaltApiKey: string;
  basaltDspark: string;
  strataHeader: string;
  strataMultiGpu: string;
  strataNoDspark: string;
  strataPath: string;
}

export interface LaunchSnippet {
  engineId: string;
  engineName: string;
  lang: 'bash' | 'yaml';
  code: string;
  /** Движок выбран в калькуляторе — вкладка по умолчанию. */
  active: boolean;
}

/** HF-идентификатор модели из geometry_source; фолбэк — id из каталога. */
export function hfModelId(model: Model): string {
  const match = /^https:\/\/huggingface\.co\/([^/]+\/[^/]+)\//.exec(model.geometry_source ?? '');
  return match ? match[1] : model.id;
}

/** GGUF-тег из названия квантизации: «GGUF Q4_K_M» → «Q4_K_M». */
function ggufTag(quant: Quantization): string {
  return quant.name.replace(/^GGUF\s+/i, '').replace(/\s+/g, '_');
}

/** Значение --quantization для серверных движков (null — квант не задаётся явно). */
function serverQuant(quant: Quantization): string | null {
  switch (quant.id) {
    case 'awq_4bit':
      return 'awq';
    case 'gptq_4bit':
      return 'gptq';
    case 'fp8':
      return 'fp8';
    default:
      return null;
  }
}

/**
 * Квант, подходящий семейству движка: если выбранный квант из другого семейства
 * (например, GGUF при движке vLLM), берём дефолт семейства движка —
 * та же логика, что в defaultQuantForEngine, но без зависимости от loader.
 */
function quantForEngine(engine: Engine, quantizations: Quantization[], preferred: Quantization): Quantization {
  if (preferred.family === engine.quant_family) return preferred;
  const familyDefault =
    engine.quant_family === 'gguf' ? 'q4_k_m' : engine.quant_family === 'nvfp4' ? 'nvfp4' : 'awq_4bit';
  return (
    quantizations.find((item) => item.id === familyDefault && item.family === engine.quant_family) ??
    quantizations.find((item) => item.family === engine.quant_family) ??
    preferred
  );
}

/** Bash-команда: бинарник + флаги через перенос строк с продолжением. */
function bashCommand(binary: string, args: string[]): string {
  if (args.length === 0) return binary;
  return [binary, ...args.map((arg) => `  ${arg}`)].join(' \\\n');
}

function vllmCode(req: LaunchRequest, engine: Engine, c: LaunchComments): string {
  const args = [
    `serve ${hfModelId(req.model)}`,
    `--max-model-len ${req.contextTokens}`,
    `--gpu-memory-utilization ${req.utilTarget}`,
  ];
  if (req.gpuCount > 1 && engine.supports_tp) args.push(`--tensor-parallel-size ${req.gpuCount}`);
  const quant = serverQuant(quantForEngine(engine, req.quantizations, req.quant));
  if (quant) args.push(`--quantization ${quant}`);
  if (isDsparkActive(engine, req.useDSpark, req.draftModel) && req.draftModel) {
    args.push(`--speculative-model ${hfModelId(req.draftModel)}`);
    args.push('--num-speculative-tokens 4');
  }
  const lines = [`# ${c.vllmHeader}`, bashCommand('vllm', args)];
  if (req.gpuCount > 1 && !engine.supports_tp) lines.push(`# ${c.vllmNoTp}`);
  return lines.join('\n');
}

function llamaCppCode(req: LaunchRequest, engine: Engine, c: LaunchComments): string {
  // -ngl — число слоёв на GPU: от общего числа отнимаем выгруженные в RAM.
  const layersOnGpu = Math.max(0, req.model.n_layers - req.offloadedLayers);
  const quant = quantForEngine(engine, req.quantizations, req.quant);
  const args = [
    `-m ${req.model.id}-${ggufTag(quant)}.gguf`,
    '--host 0.0.0.0',
    '--port 9931',
    `-ngl ${layersOnGpu}`,
    `-c ${req.contextTokens}`,
    `-np ${req.users}`,
  ];
  if (isDsparkActive(engine, req.useDSpark, req.draftModel) && req.draftModel) {
    args.push(`-md ${req.draftModel.id}-${ggufTag(quant)}.gguf`);
  }
  const lines = [`# ${c.llamaHeader}`, bashCommand('llama-server', args)];
  if (req.offloadedLayers > 0) lines.push(`# ${c.llamaOffload(req.offloadedLayers, req.model.n_layers)}`);
  lines.push(`# ${c.llamaPath}`);
  return lines.join('\n');
}

function tgiCode(req: LaunchRequest, engine: Engine, c: LaunchComments): string {
  const args = [
    'docker run --gpus all --shm-size 1g -p 8080:80',
    '  -v $PWD/data:/data',
    '  ghcr.io/huggingface/text-generation-inference:3.3.5',
    `  --model-id ${hfModelId(req.model)}`,
  ];
  if (req.gpuCount > 1) args.push(`  --num-shard ${req.gpuCount}`);
  const quant = serverQuant(quantForEngine(engine, req.quantizations, req.quant));
  if (quant === 'awq' || quant === 'gptq') args.push('  --quantize');
  const lines = [`# ${c.tgiHeader}`, args.join(' \\\n')];
  if (!engine.supports_dspark && req.useDSpark) lines.push(`# ${c.tgiNoDspark}`);
  lines.push(`# ${c.tgiNote}`);
  return lines.join('\n');
}

function sglangCode(req: LaunchRequest, engine: Engine, c: LaunchComments): string {
  const args = [
    `serve ${hfModelId(req.model)}`,
    '--host 0.0.0.0',
    '--port 30000',
    `--context-length ${req.contextTokens}`,
    `--mem-fraction-static ${req.utilTarget}`,
  ];
  if (req.gpuCount > 1 && engine.supports_tp) args.push(`--tp ${req.gpuCount}`);
  const quant = serverQuant(quantForEngine(engine, req.quantizations, req.quant));
  if (quant) args.push(`--quantization ${quant}`);
  if (isDsparkActive(engine, req.useDSpark, req.draftModel) && req.draftModel) {
    args.push('--speculative-algorithm EAGLE');
    args.push(`--speculative-draft-model-path ${hfModelId(req.draftModel)}`);
  }
  return [`# ${c.sglangHeader}`, bashCommand('sglang', args)].join('\n');
}

function basaltCode(req: LaunchRequest, engine: Engine, c: LaunchComments): string {
  const pack = quantForEngine(engine, req.quantizations, req.quant);
  const lines = [
    `# ${c.basaltHeader}`,
    'version: 2',
    `model: ${hfModelId(req.model)}`,
  ];
  if (req.quant.family === 'nvfp4') {
    lines.push(`quant: ${pack.id}`);
  } else {
    lines.push(`quant: ${pack.id} # ${c.basaltQuantWarn}`);
  }
  lines.push(`max-context: ${req.contextTokens}`);
  if (req.gpuCount > 1) lines.push(`gpu-mode: peer # ${c.basaltGpuMode}`);
  lines.push('server:', '  host: 0.0.0.0', '  port: 8000');
  lines.push(`# ${c.basaltApiKey}`);
  if (req.useDSpark) lines.push(`# ${c.basaltDspark}`);
  return lines.join('\n');
}

function strataCode(req: LaunchRequest, engine: Engine, c: LaunchComments): string {
  // Strata запускается через `strata launch`: сам скачивает движок под карту
  // и модель. Для своего GGUF — --model-path; контекст задаётся пресетами
  // --context 32k|64k|128k (произвольное число токенов не документируется),
  // поэтому в сниппет не выводится.
  const quant = quantForEngine(engine, req.quantizations, req.quant);
  const args = ['launch', `--model-path ${req.model.id}-${ggufTag(quant)}.gguf`, `--parallel ${req.users}`];
  if (req.gpuCount > 1) args.push(`--gpu ${Array.from({ length: req.gpuCount }, (_, index) => index).join(',')}`);
  args.push('--yes', '--no-tui');
  const lines = [`# ${c.strataHeader}`, bashCommand('strata', args)];
  if (req.gpuCount > 1) lines.push(`# ${c.strataMultiGpu}`);
  if (req.useDSpark) lines.push(`# ${c.strataNoDspark}`);
  lines.push(`# ${c.strataPath}`);
  return lines.join('\n');
}

/**
 * Сниппеты запуска для всех движков каталога.
 * Порядок: сначала движок из расчёта (active), затем остальные в порядке каталога.
 */
export function buildLaunchSnippets(req: LaunchRequest, comments: LaunchComments): LaunchSnippet[] {
  const generators: Record<string, (engine: Engine) => string> = {
    vllm: (engine) => vllmCode(req, engine, comments),
    llama_cpp: (engine) => llamaCppCode(req, engine, comments),
    tgi: (engine) => tgiCode(req, engine, comments),
    sglang: (engine) => sglangCode(req, engine, comments),
    basalt: (engine) => basaltCode(req, engine, comments),
    strata: (engine) => strataCode(req, engine, comments),
  };
  const langs: Record<string, 'bash' | 'yaml'> = { basalt: 'yaml' };
  const snippets: LaunchSnippet[] = [];
  const ordered = [
    ...req.engines.filter((engine) => engine.id === req.engineId),
    ...req.engines.filter((engine) => engine.id !== req.engineId),
  ];
  for (const engine of ordered) {
    const generate = generators[engine.id];
    if (!generate) continue;
    snippets.push({
      engineId: engine.id,
      engineName: engine.name,
      lang: langs[engine.id] ?? 'bash',
      code: generate(engine),
      active: engine.id === req.engineId,
    });
  }
  return snippets;
}
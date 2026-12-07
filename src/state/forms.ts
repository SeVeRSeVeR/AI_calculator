import type { Profile } from '../data/types';

export type Mode = 'a' | 'b' | 'c';

export interface ModeAForm {
  gpuId: string;
  gpuCount: number | '';
  context: number | '';
  users: number | '';
  /** Изображений в запросе для мультимодальных моделей; 0 — текст без vision. */
  images: number | '';
  profile: Profile;
  quantId: string;
  engineId: string;
  utilTarget: number | '';
  targetToks: number | '';
  useDSpark: boolean;
}

export interface ModeBForm {
  modelId: string;
  quantId: string;
  context: number | '';
  users: number | '';
  /** Изображений в запросе; рендерится только для мультимодальных моделей. */
  images: number | '';
  targetToks: number | '';
  profile: Profile;
  useDSpark: boolean;
}

export const DEFAULT_MODE_A: ModeAForm = {
  gpuId: '',
  gpuCount: 1,
  context: 8192,
  users: 1,
  images: 0,
  profile: 'chat',
  quantId: 'awq_4bit',
  engineId: 'vllm',
  utilTarget: '',
  targetToks: '',
  useDSpark: false,
};

export const DEFAULT_MODE_B: ModeBForm = {
  modelId: '',
  quantId: 'q4_k_m',
  context: 8192,
  users: 1,
  images: 0,
  targetToks: 15,
  profile: 'chat',
  useDSpark: false,
};

export const STORAGE_KEY = 'llmcalc.v1';
export const PROFILES: Profile[] = ['chat', 'rag', 'code', 'batch', 'agent', 'reasoning', 'embeddings'];

/** Одна аппаратная конфигурация в режиме сравнения. */
export interface CompareConfigForm {
  gpuId: string;
  gpuCount: number | '';
  engineId: string;
  modelId: string;
  quantId: string;
}

/**
 * Режим сравнения: общая нагрузка (контекст, пользователи, профиль)
 * и до трёх конфигураций железа с моделью.
 */
export interface CompareForm {
  context: number | '';
  users: number | '';
  profile: Profile;
  configs: CompareConfigForm[];
}

export const MAX_COMPARE_CONFIGS = 3;

export const DEFAULT_COMPARE: CompareForm = {
  context: 8192,
  users: 1,
  profile: 'chat',
  configs: [
    { gpuId: 'rtx4090', gpuCount: 1, engineId: 'vllm', modelId: 'qwen3-8b', quantId: 'awq_4bit' },
    { gpuId: 'rtx3090', gpuCount: 2, engineId: 'vllm', modelId: 'qwen3-8b', quantId: 'awq_4bit' },
  ],
};

/** Направление модели: код, агентные сценарии, рассуждение, чат, vision, эмбеддинги, draft. */
export type ModelTask = 'code' | 'agents' | 'reasoning' | 'chat' | 'multimodal' | 'embeddings' | 'draft';

export interface ModelLink {
  label: string;
  url: string;
}

export interface ModelBenchmark {
  name: string;
  url: string;
  note_ru: string;
  note_en: string;
}

/** Локали-независимые факты: ссылки и открытые тесты. */
export interface ModelGuideFacts {
  hf?: string | null;
  docs?: string | null;
  extra_links?: ModelLink[];
  benchmarks?: ModelBenchmark[];
}

/** Локализуемый текст гида. */
export interface ModelGuideText {
  tasks: ModelTask[];
  summary: string;
  pros: string[];
  cons: string[];
}

export interface ModelGuide extends ModelGuideText {
  id: string;
  facts?: ModelGuideFacts;
}
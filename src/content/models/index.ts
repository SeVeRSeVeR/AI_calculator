import type { Locale } from '../../i18n/types';
import { modelFacts } from './facts';
import { modelsEn } from './en';
import { modelsRu } from './ru';
import type { ModelGuide, ModelGuideText } from './types';

const textByLocale: Record<Locale, Record<string, ModelGuideText>> = { ru: modelsRu, en: modelsEn };

/** Гиды моделей для локали: текст + проверенные факты (ссылки, бенчмарки). */
export function getModelsGuides(locale: Locale): ModelGuide[] {
  const texts = textByLocale[locale] ?? modelsRu;
  return Object.entries(texts).map(([id, text]) => ({ id, ...text, facts: modelFacts[id] }));
}

export type { ModelBenchmark, ModelGuide, ModelGuideFacts, ModelGuideText, ModelTask } from './types';
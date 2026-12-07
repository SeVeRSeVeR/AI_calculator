// Автогенерация из drafts/model-facts.json (проверенные webfetch ссылки и лидерборды). Не править руками.
import type { ModelGuideFacts } from './types';

export const modelFacts: Record<string, ModelGuideFacts> = {
  "llama-3.1-8b": {
    "hf": "https://huggingface.co/meta-llama/Llama-3.1-8B-Instruct",
    "docs": "https://ai.meta.com/blog/meta-llama-3-1/",
    "extra_links": [
      {
        "label": "GitHub",
        "url": "https://github.com/meta-llama/llama"
      }
    ],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "LongBench",
        "url": "https://github.com/THUDM/LongBench",
        "note_ru": "Бенчмарк понимания длинного контекста",
        "note_en": "Benchmark for long-context understanding"
      }
    ]
  },
  "llama-3.1-405b": {
    "hf": "https://huggingface.co/meta-llama/Llama-3.1-405B-Instruct",
    "docs": "https://ai.meta.com/blog/meta-llama-3-1/",
    "extra_links": [
      {
        "label": "GitHub",
        "url": "https://github.com/meta-llama/llama"
      }
    ],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "LongBench",
        "url": "https://github.com/THUDM/LongBench",
        "note_ru": "Бенчмарк понимания длинного контекста",
        "note_en": "Benchmark for long-context understanding"
      },
      {
        "name": "MATH-500",
        "url": "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
        "note_ru": "Олимпиадные задачи по математике (подмножество MATH)",
        "note_en": "Competition-level math problems (subset of the MATH benchmark)"
      }
    ]
  },
  "llama-3.3-70b": {
    "hf": "https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct",
    "docs": "https://github.com/meta-llama/llama",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "LongBench",
        "url": "https://github.com/THUDM/LongBench",
        "note_ru": "Бенчмарк понимания длинного контекста",
        "note_en": "Benchmark for long-context understanding"
      }
    ]
  },
  "llama-3.2-3b": {
    "hf": "https://huggingface.co/meta-llama/Llama-3.2-3B-Instruct",
    "docs": "https://github.com/meta-llama/llama",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      }
    ]
  },
  "qwen3-8b": {
    "hf": "https://huggingface.co/Qwen/Qwen3-8B",
    "docs": "https://github.com/QwenLM/Qwen3",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "MATH-500",
        "url": "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
        "note_ru": "Олимпиадные задачи по математике (подмножество MATH)",
        "note_en": "Competition-level math problems (subset of the MATH benchmark)"
      }
    ]
  },
  "qwen3-14b": {
    "hf": "https://huggingface.co/Qwen/Qwen3-14B",
    "docs": "https://github.com/QwenLM/Qwen3",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "MATH-500",
        "url": "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
        "note_ru": "Олимпиадные задачи по математике (подмножество MATH)",
        "note_en": "Competition-level math problems (subset of the MATH benchmark)"
      }
    ]
  },
  "qwen3-32b": {
    "hf": "https://huggingface.co/Qwen/Qwen3-32B",
    "docs": "https://github.com/QwenLM/Qwen3",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "MATH-500",
        "url": "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
        "note_ru": "Олимпиадные задачи по математике (подмножество MATH)",
        "note_en": "Competition-level math problems (subset of the MATH benchmark)"
      },
      {
        "name": "GPQA",
        "url": "https://github.com/idavidrein/gpqa",
        "note_ru": "Научный QA уровня аспирантуры («google-proof»)",
        "note_en": "Graduate-level Google-proof science QA"
      }
    ]
  },
  "qwen2.5-coder-32b": {
    "hf": "https://huggingface.co/Qwen/Qwen2.5-Coder-32B-Instruct",
    "docs": "https://qwenlm.github.io/blog/qwen2.5-coder/",
    "extra_links": [
      {
        "label": "GitHub",
        "url": "https://github.com/QwenLM/Qwen2.5-Coder"
      }
    ],
    "benchmarks": [
      {
        "name": "SWE-bench",
        "url": "https://www.swebench.com/",
        "note_ru": "Решение реальных GitHub-задач из открытых проектов",
        "note_en": "Resolving real GitHub issues from real open-source projects"
      },
      {
        "name": "LiveCodeBench",
        "url": "https://livecodebench.github.io/",
        "note_ru": "Генерация кода на свежих задачах без утечек в обучение",
        "note_en": "Contamination-free code generation on fresh contest problems"
      }
    ]
  },
  "qwen2.5-72b": {
    "hf": "https://huggingface.co/Qwen/Qwen2.5-72B-Instruct",
    "docs": "https://qwenlm.github.io/blog/qwen2.5/",
    "extra_links": [
      {
        "label": "GitHub",
        "url": "https://github.com/QwenLM/Qwen2.5"
      }
    ],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "MATH-500",
        "url": "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
        "note_ru": "Олимпиадные задачи по математике (подмножество MATH)",
        "note_en": "Competition-level math problems (subset of the MATH benchmark)"
      }
    ]
  },
  "qwen3-30b-a3b": {
    "hf": "https://huggingface.co/Qwen/Qwen3-30B-A3B",
    "docs": "https://github.com/QwenLM/Qwen3",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "MATH-500",
        "url": "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
        "note_ru": "Олимпиадные задачи по математике (подмножество MATH)",
        "note_en": "Competition-level math problems (subset of the MATH benchmark)"
      }
    ]
  },
  "qwen3-235b-a22b": {
    "hf": "https://huggingface.co/Qwen/Qwen3-235B-A22B",
    "docs": "https://github.com/QwenLM/Qwen3",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "MATH-500",
        "url": "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
        "note_ru": "Олимпиадные задачи по математике (подмножество MATH)",
        "note_en": "Competition-level math problems (subset of the MATH benchmark)"
      },
      {
        "name": "GPQA",
        "url": "https://github.com/idavidrein/gpqa",
        "note_ru": "Научный QA уровня аспирантуры («google-proof»)",
        "note_en": "Graduate-level Google-proof science QA"
      }
    ]
  },
  "qwen3-next-80b-a3b": {
    "hf": "https://huggingface.co/Qwen/Qwen3-Next-80B-A3B-Instruct",
    "docs": "https://github.com/QwenLM/Qwen3",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "LongBench",
        "url": "https://github.com/THUDM/LongBench",
        "note_ru": "Бенчмарк понимания длинного контекста",
        "note_en": "Benchmark for long-context understanding"
      },
      {
        "name": "MATH-500",
        "url": "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
        "note_ru": "Олимпиадные задачи по математике (подмножество MATH)",
        "note_en": "Competition-level math problems (subset of the MATH benchmark)"
      }
    ]
  },
  "gemma-3-27b": {
    "hf": "https://huggingface.co/google/gemma-3-27b-it",
    "docs": "https://deepmind.google/models/gemma/",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "MATH-500",
        "url": "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
        "note_ru": "Олимпиадные задачи по математике (подмножество MATH)",
        "note_en": "Competition-level math problems (subset of the MATH benchmark)"
      }
    ]
  },
  "gemma-3-12b": {
    "hf": "https://huggingface.co/google/gemma-3-12b-it",
    "docs": "https://deepmind.google/models/gemma/",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      }
    ]
  },
  "gemma-3-4b": {
    "hf": "https://huggingface.co/google/gemma-3-4b-it",
    "docs": "https://deepmind.google/models/gemma/",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      }
    ]
  },
  "gemma-2-9b": {
    "hf": "https://huggingface.co/google/gemma-2-9b-it",
    "docs": "https://deepmind.google/models/gemma/",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      }
    ]
  },
  "mistral-small-3.2-24b": {
    "hf": "https://huggingface.co/mistralai/Mistral-Small-3.2-24B-Instruct-2506",
    "docs": "https://mistral.ai/news/mistral-small-3",
    "extra_links": [
      {
        "label": "GitHub",
        "url": "https://github.com/mistralai/mistral-common"
      }
    ],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      }
    ]
  },
  "mistral-nemo-12b": {
    "hf": "https://huggingface.co/mistralai/Mistral-Nemo-Instruct-2407",
    "docs": "https://docs.mistral.ai/",
    "extra_links": [
      {
        "label": "GitHub",
        "url": "https://github.com/mistralai"
      }
    ],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      }
    ]
  },
  "phi-3-medium-14b": {
    "hf": "https://huggingface.co/microsoft/Phi-3-medium-128k-instruct",
    "docs": "https://arxiv.org/abs/2404.14219",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "MATH-500",
        "url": "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
        "note_ru": "Олимпиадные задачи по математике (подмножество MATH)",
        "note_en": "Competition-level math problems (subset of the MATH benchmark)"
      },
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      }
    ]
  },
  "mixtral-8x7b": {
    "hf": "https://huggingface.co/mistralai/Mixtral-8x7B-Instruct-v0.1",
    "docs": "https://mistral.ai/news/mixtral-of-experts/",
    "extra_links": [
      {
        "label": "GitHub",
        "url": "https://github.com/mistralai"
      }
    ],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      }
    ]
  },
  "mixtral-8x22b": {
    "hf": "https://huggingface.co/mistralai/Mixtral-8x22B-Instruct-v0.1",
    "docs": "https://mistral.ai/news/mixtral-of-experts/",
    "extra_links": [
      {
        "label": "GitHub",
        "url": "https://github.com/mistralai"
      }
    ],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      }
    ]
  },
  "deepseek-v3": {
    "hf": "https://huggingface.co/deepseek-ai/DeepSeek-V3",
    "docs": "https://github.com/deepseek-ai/DeepSeek-V3",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "MATH-500",
        "url": "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
        "note_ru": "Олимпиадные задачи по математике (подмножество MATH)",
        "note_en": "Competition-level math problems (subset of the MATH benchmark)"
      },
      {
        "name": "GPQA",
        "url": "https://github.com/idavidrein/gpqa",
        "note_ru": "Научный QA уровня аспирантуры («google-proof»)",
        "note_en": "Graduate-level Google-proof science QA"
      }
    ]
  },
  "deepseek-r1-distill-qwen-32b": {
    "hf": "https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Qwen-32B",
    "docs": "https://github.com/deepseek-ai/DeepSeek-R1",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "MATH-500",
        "url": "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
        "note_ru": "Олимпиадные задачи по математике (подмножество MATH)",
        "note_en": "Competition-level math problems (subset of the MATH benchmark)"
      },
      {
        "name": "GPQA",
        "url": "https://github.com/idavidrein/gpqa",
        "note_ru": "Научный QA уровня аспирантуры («google-proof»)",
        "note_en": "Graduate-level Google-proof science QA"
      },
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      }
    ]
  },
  "gpt-oss-120b": {
    "hf": "https://huggingface.co/openai/gpt-oss-120b",
    "docs": "https://github.com/openai/gpt-oss",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "MATH-500",
        "url": "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
        "note_ru": "Олимпиадные задачи по математике (подмножество MATH)",
        "note_en": "Competition-level math problems (subset of the MATH benchmark)"
      },
      {
        "name": "GPQA",
        "url": "https://github.com/idavidrein/gpqa",
        "note_ru": "Научный QA уровня аспирантуры («google-proof»)",
        "note_en": "Graduate-level Google-proof science QA"
      }
    ]
  },
  "gpt-oss-20b": {
    "hf": "https://huggingface.co/openai/gpt-oss-20b",
    "docs": "https://github.com/openai/gpt-oss",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "MATH-500",
        "url": "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
        "note_ru": "Олимпиадные задачи по математике (подмножество MATH)",
        "note_en": "Competition-level math problems (subset of the MATH benchmark)"
      }
    ]
  },
  "yi-1.5-34b": {
    "hf": "https://huggingface.co/01-ai/Yi-1.5-34B-Chat",
    "docs": "https://github.com/01-ai/Yi",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "MATH-500",
        "url": "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
        "note_ru": "Олимпиадные задачи по математике (подмножество MATH)",
        "note_en": "Competition-level math problems (subset of the MATH benchmark)"
      }
    ]
  },
  "glm-4.5-air": {
    "hf": "https://huggingface.co/zai-org/GLM-4.5-Air",
    "docs": "https://z.ai/blog/glm-4.5",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "MATH-500",
        "url": "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
        "note_ru": "Олимпиадные задачи по математике (подмножество MATH)",
        "note_en": "Competition-level math problems (subset of the MATH benchmark)"
      },
      {
        "name": "GPQA",
        "url": "https://github.com/idavidrein/gpqa",
        "note_ru": "Научный QA уровня аспирантуры («google-proof»)",
        "note_en": "Graduate-level Google-proof science QA"
      }
    ]
  },
  "kimi-k2.6": {
    "hf": "https://huggingface.co/moonshotai/Kimi-K2.6",
    "docs": "https://github.com/MoonshotAI/Kimi-K2",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "SWE-bench",
        "url": "https://www.swebench.com/",
        "note_ru": "Решение реальных GitHub-задач из открытых проектов",
        "note_en": "Resolving real GitHub issues from real open-source projects"
      },
      {
        "name": "LiveCodeBench",
        "url": "https://livecodebench.github.io/",
        "note_ru": "Генерация кода на свежих задачах без утечек в обучение",
        "note_en": "Contamination-free code generation on fresh contest problems"
      }
    ]
  },
  "dspark-draft-qwen3-8b": {
    "hf": "https://huggingface.co/Qwen/Qwen3-8B",
    "docs": null,
    "extra_links": [],
    "benchmarks": []
  },
  "dspark-draft-llama-3.1-8b": {
    "hf": "https://huggingface.co/meta-llama/Llama-3.1-8B-Instruct",
    "docs": null,
    "extra_links": [],
    "benchmarks": []
  },
  "dspark-draft-deepseek-v4-flash": {
    "hf": null,
    "docs": null,
    "extra_links": [],
    "benchmarks": []
  },
  "dspark-draft-kimi-k3": {
    "hf": null,
    "docs": null,
    "extra_links": [],
    "benchmarks": []
  },
  "qwen3-embedding-0.6b": {
    "hf": "https://huggingface.co/Qwen/Qwen3-Embedding-0.6B",
    "docs": "https://qwenlm.github.io/blog/qwen3-embedding/",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "MTEB",
        "url": "https://huggingface.co/spaces/mteb/leaderboard",
        "note_ru": "Лидерборд эмбеддинг-моделей по множеству задач",
        "note_en": "Leaderboard for embedding models across many tasks"
      }
    ]
  },
  "qwen3-embedding-8b": {
    "hf": "https://huggingface.co/Qwen/Qwen3-Embedding-8B",
    "docs": "https://qwenlm.github.io/blog/qwen3-embedding/",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "MTEB",
        "url": "https://huggingface.co/spaces/mteb/leaderboard",
        "note_ru": "Лидерборд эмбеддинг-моделей по множеству задач",
        "note_en": "Leaderboard for embedding models across many tasks"
      }
    ]
  },
  "bge-m3": {
    "hf": "https://huggingface.co/BAAI/bge-m3",
    "docs": "https://github.com/FlagOpen/FlagEmbedding",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "MTEB",
        "url": "https://huggingface.co/spaces/mteb/leaderboard",
        "note_ru": "Лидерборд эмбеддинг-моделей по множеству задач",
        "note_en": "Leaderboard for embedding models across many tasks"
      }
    ]
  },
  "e5-large-v2": {
    "hf": "https://huggingface.co/intfloat/e5-large-v2",
    "docs": "https://github.com/microsoft/unilm",
    "extra_links": [],
    "benchmarks": [
      {
        "name": "MTEB",
        "url": "https://huggingface.co/spaces/mteb/leaderboard",
        "note_ru": "Лидерборд эмбеддинг-моделей по множеству задач",
        "note_en": "Leaderboard for embedding models across many tasks"
      }
    ]
  },
  "llama-4-scout": {
    "hf": "https://huggingface.co/meta-llama/Llama-4-Scout-17B-16E-Instruct",
    "docs": "https://ai.meta.com/blog/meta-llama-4/",
    "extra_links": [
      {
        "label": "GitHub",
        "url": "https://github.com/meta-llama/llama"
      }
    ],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "LongBench",
        "url": "https://github.com/THUDM/LongBench",
        "note_ru": "Бенчмарк понимания длинного контекста",
        "note_en": "Benchmark for long-context understanding"
      }
    ]
  },
  "llama-4-maverick": {
    "hf": "https://huggingface.co/meta-llama/Llama-4-Maverick-17B-128E-Instruct",
    "docs": "https://ai.meta.com/blog/meta-llama-4/",
    "extra_links": [
      {
        "label": "GitHub",
        "url": "https://github.com/meta-llama/llama"
      }
    ],
    "benchmarks": [
      {
        "name": "LMArena (Chatbot Arena)",
        "url": "https://lmarena.ai/",
        "note_ru": "Краудсорсинговый Elo-рейтинг чат-моделей",
        "note_en": "Crowd-voted Elo ranking of chat models"
      },
      {
        "name": "LongBench",
        "url": "https://github.com/THUDM/LongBench",
        "note_ru": "Бенчмарк понимания длинного контекста",
        "note_en": "Benchmark for long-context understanding"
      }
    ]
  }
};

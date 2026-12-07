// Автогенерация из drafts/models-content-draft.json; паритет с другой локалью контролируется тестом.
import type { ModelGuideText } from './types';

export const modelsEn: Record<string, ModelGuideText> = {
  "llama-3.1-8b": {
    "tasks": [
      "chat"
    ],
    "summary": "Meta's versatile 8B assistant with a 128K context window. A good balance of quality and speed for local use.",
    "pros": [
      "Fits easily in 8-10 GB of VRAM at 4-bit",
      "Wide support in llama.cpp, vLLM and SGLang",
      "128K context covers most tasks"
    ],
    "cons": [
      "Llama Community license restricts large-scale products",
      "Trails 70B models on complex reasoning",
      "Text-only, no image support"
    ]
  },
  "llama-3.3-70b": {
    "tasks": [
      "chat"
    ],
    "summary": "Meta's flagship 70B dense model with 128K context. Quality near the top of open models, but it demands serious hardware.",
    "pros": [
      "Frontier-class quality among open models",
      "128K context with mature framework support"
    ],
    "cons": [
      "Needs 40+ GB VRAM at 4-bit, multi-GPU setups typical",
      "Dense design: slow inference on a single GPU",
      "Llama Community license with usage restrictions"
    ]
  },
  "llama-3.2-3b": {
    "tasks": [
      "chat"
    ],
    "summary": "Meta's compact 3B text model with 128K context. For fast local scenarios on modest hardware.",
    "pros": [
      "Runs on 4-6 GB VRAM and even on CPU",
      "128K context at a very small size",
      "High generation speed"
    ],
    "cons": [
      "Reasoning and coding quality limited by model size"
    ]
  },
  "llama-3.1-405b": {
    "tasks": [
      "chat"
    ],
    "summary": "Meta's largest open dense model. Quality near closed flagships, but local hosting needs data-center class hardware.",
    "pros": [
      "One of the best qualities among open models",
      "128K context window"
    ],
    "cons": [
      "Hundreds of GB of VRAM: needs a multi-server cluster",
      "Dense design makes inference costly and slow",
      "Llama Community license with restrictions"
    ]
  },
  "qwen3-8b": {
    "tasks": [
      "chat",
      "reasoning"
    ],
    "summary": "Dense Qwen3 8B with thinking and non-thinking modes under Apache-2.0. A great all-rounder for a local assistant.",
    "pros": [
      "Apache-2.0: free commercial use",
      "Thinking mode boosts reasoning quality",
      "Lightweight: 6-8 GB VRAM at 4-bit"
    ],
    "cons": [
      "Context capped at 40K tokens",
      "Slower than MoE counterparts at inference",
      "Knowledge trails larger models"
    ]
  },
  "qwen3-14b": {
    "tasks": [
      "chat",
      "reasoning"
    ],
    "summary": "Dense Qwen3 14B with thinking and non-thinking modes. Noticeably smarter than the 8B at moderate hardware demands.",
    "pros": [
      "Apache-2.0 with mature llama.cpp and vLLM support",
      "Strong reasoning for its size",
      "About 10-12 GB VRAM at 4-bit"
    ],
    "cons": [
      "40K context is small for long documents",
      "Needs more VRAM than the 8B variant"
    ]
  },
  "qwen3-32b": {
    "tasks": [
      "chat",
      "reasoning"
    ],
    "summary": "Dense Qwen3 32B: one of the best open options for reasoning and coding. Context capped at 40K.",
    "pros": [
      "High logic and coding quality among dense models",
      "Apache-2.0 with full framework support",
      "About 20 GB VRAM at 4-bit"
    ],
    "cons": [
      "40K context is a caveat for long tasks",
      "Dense model: not fast on a single GPU"
    ]
  },
  "qwen2.5-coder-32b": {
    "tasks": [
      "code",
      "agents"
    ],
    "summary": "Specialized Qwen2.5 Coder 32B coding model. One of the strongest open options for code and tool calling.",
    "pros": [
      "Excellent code quality and completion",
      "Good at function calling and agentic scenarios",
      "Apache-2.0 with wide support"
    ],
    "cons": [
      "32K context limits large repositories",
      "32B dense needs about 20 GB VRAM at 4-bit",
      "Outdated versus newer generations"
    ]
  },
  "qwen2.5-72b": {
    "tasks": [
      "chat"
    ],
    "summary": "Flagship dense Qwen2.5 72B. Quality above the open-model average, but the license is research-only.",
    "pros": [
      "One of the best qualities among dense 2024 models",
      "Supported by vLLM, llama.cpp and SGLang"
    ],
    "cons": [
      "Non-commercial license restricts product use",
      "About 40 GB VRAM at 4-bit, needs a serious server",
      "32K context is small for a flagship"
    ]
  },
  "qwen3-30b-a3b": {
    "tasks": [
      "chat",
      "reasoning"
    ],
    "summary": "Lightweight Qwen3 MoE: 30B total but only 3B active. Fast inference with 8B-to-14B class quality.",
    "pros": [
      "Only 3B active params: fast generation",
      "Apache-2.0 with support in all frameworks",
      "Good quality for its class"
    ],
    "cons": [
      "30B weights need about 18-20 GB VRAM at 4-bit",
      "40K context is limited",
      "Quality trails dense 32B on hard tasks"
    ]
  },
  "qwen3-235b-a22b": {
    "tasks": [
      "chat",
      "reasoning"
    ],
    "summary": "Flagship Qwen3 MoE: 235B total, 22B active, 128K context. Quality near closed flagships.",
    "pros": [
      "Top-tier reasoning and coding among open models",
      "Apache-2.0 with 128K context",
      "Reasonable speed for a MoE of this size"
    ],
    "cons": [
      "Weights need 120+ GB VRAM at 4-bit",
      "Local hosting requires server-class hardware",
      "Heavy memory footprint from the MoE structure"
    ]
  },
  "qwen3-next-80b-a3b": {
    "tasks": [
      "chat"
    ],
    "summary": "Qwen3-Next MoE on a hybrid attention design: 80B total, 3B active, 256K context. Fast on long contexts.",
    "pros": [
      "256K context handles long documents",
      "3B active: high generation speed",
      "Apache-2.0 with vLLM and SGLang support"
    ],
    "cons": [
      "80B weights: about 45-50 GB VRAM at 4-bit",
      "Hybrid architecture needs recent engine versions",
      "Quality trails the 235B flagship"
    ]
  },
  "gemma-3-27b": {
    "tasks": [
      "multimodal",
      "chat"
    ],
    "summary": "Google's flagship Gemma 3 multimodal model: text and images with 128K context. One of the best open vision assistants.",
    "pros": [
      "High-quality vision among open models",
      "128K context window",
      "Supported in llama.cpp, vLLM and Ollama"
    ],
    "cons": [
      "About 16-18 GB VRAM at 4-bit: needs a good GPU",
      "Large head_dim inflates the KV cache",
      "Gemma Terms of Use carry restrictions"
    ]
  },
  "gemma-3-12b": {
    "tasks": [
      "multimodal",
      "chat"
    ],
    "summary": "Mid-size Gemma 3 multimodal model: vision and text at about 8 GB VRAM in 4-bit. A great single-GPU option.",
    "pros": [
      "Compact: fits in 8-10 GB VRAM",
      "Vision with 128K context",
      "Decent reasoning for its size"
    ],
    "cons": [
      "Large head_dim inflates the KV cache on long context",
      "Trails 27B in depth of understanding"
    ]
  },
  "gemma-3-4b": {
    "tasks": [
      "multimodal",
      "chat"
    ],
    "summary": "The smallest Gemma 3 model with vision support. For modest machines and quick multimodal scenarios.",
    "pros": [
      "Only about 3-4 GB VRAM at 4-bit",
      "Vision at a very small size",
      "Fast on both CPU and GPU"
    ],
    "cons": [
      "Answer quality limited by model size",
      "Large head_dim inflates the KV cache",
      "128K context unrealistic on a small GPU"
    ]
  },
  "gemma-2-9b": {
    "tasks": [
      "chat"
    ],
    "summary": "Previous-generation Gemma 2 9B: text-only, just 8K context. Outdated but fast and light.",
    "pros": [
      "Lightweight: about 6 GB VRAM at 4-bit",
      "Good text quality for 9B",
      "Excellent llama.cpp optimization"
    ],
    "cons": [
      "8K context is critically small",
      "No multimodality",
      "Legacy generation, outpaced by newer models"
    ]
  },
  "mistral-small-3.2-24b": {
    "tasks": [
      "multimodal",
      "chat"
    ],
    "summary": "Mistral Small 3.2 24B multimodal model with 128K context under Apache-2.0. A fast vision-capable assistant.",
    "pros": [
      "Apache-2.0: fully free to use",
      "Vision, 128K context and tool calling",
      "About 14-16 GB VRAM at 4-bit"
    ],
    "cons": [
      "Reasoning quality trails larger models",
      "Weaker at code than dedicated coding models"
    ]
  },
  "mistral-nemo-12b": {
    "tasks": [
      "chat"
    ],
    "summary": "A joint Mistral and NVIDIA 12B model with 128K context under Apache-2.0. A solid mid-size assistant.",
    "pros": [
      "Apache-2.0 with 128K context",
      "Well optimized for the 12B class",
      "About 8 GB VRAM at 4-bit"
    ],
    "cons": [
      "Quality trails modern 20B+ models",
      "Fewer agentic presets than Mistral Small"
    ]
  },
  "phi-3-medium-14b": {
    "tasks": [
      "chat"
    ],
    "summary": "Microsoft Phi-3 dense 14B with 128K context under MIT. Strong at reasoning for its class.",
    "pros": [
      "MIT license: fully free to use",
      "Strong reasoning for 14B",
      "128K context at a compact size"
    ],
    "cons": [
      "2024 generation, outpaced by newer models",
      "About 10 GB VRAM at 4-bit",
      "Weak tool calling and agentic scenarios"
    ]
  },
  "mixtral-8x7b": {
    "tasks": [
      "chat"
    ],
    "summary": "The first widely known MoE model: 47B total, 13B active, 32K context. A classic, now dated.",
    "pros": [
      "13B active: fast generation",
      "Apache-2.0 with a huge quant and tool ecosystem",
      "Fits in about 24-26 GB VRAM at 4-bit"
    ],
    "cons": [
      "32K context is small",
      "Quality outdated versus 2025+ models",
      "No built-in tool calling"
    ]
  },
  "mixtral-8x22b": {
    "tasks": [
      "chat"
    ],
    "summary": "Mistral's large MoE model: 141B total, 39B active, 64K context. Demanding on memory.",
    "pros": [
      "Good text quality for its MoE era",
      "Apache-2.0 license",
      "39B active params keep speed decent"
    ],
    "cons": [
      "141B weights: 75+ GB VRAM at 4-bit",
      "Slower on long context due to KV cache",
      "Retired Mistral generation"
    ]
  },
  "deepseek-v3": {
    "tasks": [
      "chat"
    ],
    "summary": "DeepSeek's first open MoE model at closed-flagship level: 671B total, 37B active, compact MLA cache.",
    "pros": [
      "Flagship-level coding and reasoning quality",
      "MLA keeps the KV cache compact on long context",
      "37B active: decent speed for a MoE"
    ],
    "cons": [
      "671B weights: 350+ GB in fp8, needs a server",
      "MLA implementation requires engine support",
      "Tailored DeepSeek license rather than Apache"
    ]
  },
  "deepseek-v4-flash": {
    "tasks": [
      "chat",
      "reasoning"
    ],
    "summary": "Lightweight DeepSeek V4 MoE: 284B total, 13B active, context up to 1M tokens. A fast option for long documents.",
    "pros": [
      "1M context: whole books and repositories",
      "13B active: high speed",
      "MLA keeps the KV cache compact"
    ],
    "cons": [
      "284B weights: about 150 GB VRAM in fp8",
      "Tooling ecosystem still forming"
    ]
  },
  "deepseek-v4-pro": {
    "tasks": [
      "chat",
      "reasoning"
    ],
    "summary": "DeepSeek V4 flagship MoE: 1.6T total, 49B active, 1M context. Quality on par with the best closed models.",
    "pros": [
      "Top quality among open models",
      "1M token context",
      "MLA architecture saves memory"
    ],
    "cons": [
      "1.6T weights: hundreds of GB, cluster only",
      "Expensive to run for local inference",
      "Fresh release: engine optimizations still landing"
    ]
  },
  "llama-4-scout": {
    "tasks": [
      "multimodal",
      "chat"
    ],
    "summary": "Meta's first Llama 4 MoE: 109B total, 17B active, vision and a record 10M context.",
    "pros": [
      "Up to 10M context: largest among open models",
      "Multimodality built in",
      "17B active fits on one server GPU"
    ],
    "cons": [
      "109B weights: about 60 GB VRAM at 4-bit",
      "Llama 4 Community license carries restrictions",
      "Reasoning trails DeepSeek flagships"
    ]
  },
  "llama-4-maverick": {
    "tasks": [
      "multimodal",
      "chat"
    ],
    "summary": "Large Llama 4 MoE: 400B total, 17B active, vision and 1M context.",
    "pros": [
      "Better quality than Scout at the same active size",
      "Vision with 1M context",
      "17B active keeps speed sensible"
    ],
    "cons": [
      "400B weights: 220+ GB VRAM at 4-bit",
      "Needs server-class hardware",
      "Llama 4 Community license terms"
    ]
  },
  "kimi-k2.6": {
    "tasks": [
      "agents",
      "chat"
    ],
    "summary": "Moonshot's 1T-parameter Kimi MoE: tuned for tool calling and agentic scenarios, 256K context.",
    "pros": [
      "One of the best open models for tool calling",
      "256K context window",
      "Modified MIT: permissive license"
    ],
    "cons": [
      "1T weights: server class only, hundreds of GB",
      "MLA model: engine must support MLA",
      "Quant ecosystem thinner than Qwen's"
    ]
  },
  "glm-4.5-air": {
    "tasks": [
      "chat",
      "reasoning"
    ],
    "summary": "Zhipu's lightweight GLM-4.5 MoE: 106B total, 12B active, hybrid reasoning and an MIT license.",
    "pros": [
      "MIT license: fully free to use",
      "Thinking mode for complex tasks",
      "12B active params: fast generation"
    ],
    "cons": [
      "106B weights: about 55-60 GB VRAM at 4-bit",
      "Good agentic ability but not top-tier",
      "Fresh release: some tooling not yet optimized"
    ]
  },
  "gpt-oss-120b": {
    "tasks": [
      "agents",
      "reasoning"
    ],
    "summary": "OpenAI's open reasoning model in the o-series style: 117B total MoE, 5.1B active, adjustable reasoning.",
    "pros": [
      "Adjustable thinking level",
      "Strong tool calling and agentic behavior",
      "Apache-2.0 with MXFP4 optimization"
    ],
    "cons": [
      "About 117B weights: roughly 60 GB VRAM at 4-bit",
      "MXFP4 quantization format not supported by all tools",
      "Reasoning spends extra tokens"
    ]
  },
  "gpt-oss-20b": {
    "tasks": [
      "agents",
      "reasoning"
    ],
    "summary": "Compact sibling of gpt-oss-120b: 21B total MoE, 3.6B active. Reasoning and tooling on a consumer GPU.",
    "pros": [
      "Fits in about 12-16 GB VRAM",
      "Reasoning mode and tool calling",
      "Apache-2.0 license"
    ],
    "cons": [
      "Quality trails the 120B variant",
      "MXFP4 quantization needs engine support",
      "Spends tokens on thinking"
    ]
  },
  "deepseek-r1-distill-qwen-32b": {
    "tasks": [
      "reasoning"
    ],
    "summary": "DeepSeek R1 distill built on Qwen 32B: trained to reason step by step. A strong open reasoning model.",
    "pros": [
      "Powerful reasoning for a dense model",
      "MIT license",
      "128K context"
    ],
    "cons": [
      "Verbose: spends many tokens on thinking",
      "About 20 GB VRAM at 4-bit",
      "Weaker at code and tooling than full R1"
    ]
  },
  "yi-1.5-34b": {
    "tasks": [
      "chat"
    ],
    "summary": "01.AI's dense 34B Yi model under Apache-2.0. A solid 2024-era assistant, though the line has stalled.",
    "pros": [
      "Apache-2.0 with good text quality",
      "Bilingual: Chinese and English"
    ],
    "cons": [
      "32K context is small",
      "Abandoned line, outpaced by newer models",
      "About 20 GB VRAM at 4-bit"
    ]
  },
  "mimo_v2_6_pro": {
    "tasks": [
      "reasoning",
      "chat"
    ],
    "summary": "Xiaomi's flagship MiMo MoE: 1T total, 42B active, tuned for reasoning and math, 1M context.",
    "pros": [
      "Strong reasoning and math",
      "MIT license",
      "1M token context"
    ],
    "cons": [
      "1T weights: hundreds of GB, server class",
      "Gated repo: HF registration required",
      "Tooling ecosystem still forming"
    ]
  },
  "deepseek_v4_1_flash": {
    "tasks": [
      "chat",
      "reasoning"
    ],
    "summary": "Updated lightweight DeepSeek V4.1 MoE: 552B total, 16B active, MIT license and 1M context.",
    "pros": [
      "MIT license: fully free to use",
      "16B active: fast generation",
      "1M context with MLA cache"
    ],
    "cons": [
      "552B weights: 280+ GB in fp8",
      "Fresh model: engine support is recent"
    ]
  },
  "kimi_k3": {
    "tasks": [
      "agents",
      "reasoning"
    ],
    "summary": "Moonshot's giant Kimi K3 MoE: 2.8T total, 104B active, hybrid architecture and 1M context.",
    "pros": [
      "Flagship reasoning and tooling quality",
      "1M context window",
      "Hybrid KDA/MLA architecture saves KV cache"
    ],
    "cons": [
      "2.8T weights: large cluster only",
      "Commercial use restricted by the license",
      "Extremely resource-hungry inference"
    ]
  },
  "qwen3_8_2_4t_a95b": {
    "tasks": [
      "chat",
      "reasoning"
    ],
    "summary": "Alibaba's largest open Qwen3.8 MoE: 2.4T total, 95B active, 256K context. Flagship quality.",
    "pros": [
      "Top quality among open MoE models",
      "256K context",
      "95B active gives decent speed for the scale"
    ],
    "cons": [
      "2.4T weights: data-center only",
      "Special Qwen3.8-Max license is non-commercial",
      "Quantization ecosystem still growing"
    ]
  },
  "glm_5_3": {
    "tasks": [
      "agents",
      "reasoning"
    ],
    "summary": "Flagship of the GLM-5 MoE line: 744B total, 40B active, strong in agentic scenarios and code, 1M context.",
    "pros": [
      "Strong tool calling and coding",
      "1M context window",
      "Commercial use allowed"
    ],
    "cons": [
      "744B weights: 370+ GB in fp8",
      "Fresh release: engine optimizations ongoing",
      "Tailored GLM-5.3 license"
    ]
  },
  "minimax_m3": {
    "tasks": [
      "agents",
      "chat"
    ],
    "summary": "MiniMax M3 MoE: 428B total, 23B active, long contexts up to 1M and agentic scenarios.",
    "pros": [
      "Good at tooling and long dialogues",
      "1M context window",
      "23B active: tolerable speed"
    ],
    "cons": [
      "428B weights: 220+ GB VRAM at 4-bit",
      "MiniMax Community license is non-commercial",
      "Smaller quantization ecosystem"
    ]
  },
  "mistral_small_4_119b": {
    "tasks": [
      "agents",
      "chat"
    ],
    "summary": "MoE evolution of Mistral Small: 119B total, just 6.5B active, 256K context and Apache-2.0.",
    "pros": [
      "6.5B active: very fast generation",
      "Apache-2.0 with 256K context",
      "Good tool calling"
    ],
    "cons": [
      "119B weights: about 60-65 GB VRAM at 4-bit",
      "Fresh release: framework support is recent"
    ]
  },
  "qwen3_6_35b_a3b": {
    "tasks": [
      "chat"
    ],
    "summary": "Compact Qwen3.6 MoE: 35B total, 3B active, 256K context. A fast assistant for a single GPU.",
    "pros": [
      "3B active: high speed",
      "256K context at a small size",
      "Apache-2.0 license"
    ],
    "cons": [
      "35B weights: about 20 GB VRAM at 4-bit",
      "Quality trails higher models in the line",
      "Quantization ecosystem still growing"
    ]
  },
  "qwen3_8_27b": {
    "tasks": [
      "chat",
      "reasoning"
    ],
    "summary": "Dense Qwen3.8 27B with 256K context under Apache-2.0. A general assistant for a powerful GPU.",
    "pros": [
      "Long 256K context for a dense model",
      "Apache-2.0 license",
      "Good quality for a dense 27B"
    ],
    "cons": [
      "Dense: about 16-18 GB VRAM at 4-bit, slower than MoE",
      "Fresh release: tooling catching up"
    ]
  },
  "gemma_4_31b": {
    "tasks": [
      "multimodal",
      "chat"
    ],
    "summary": "Google's flagship Gemma 4 multimodal model: 31B, vision, 256K context and Apache-2.0.",
    "pros": [
      "Vision and text at 256K context",
      "Apache-2.0: free license",
      "Good quality on a single GPU"
    ],
    "cons": [
      "About 18-20 GB VRAM at 4-bit",
      "Large head_dim inflates the KV cache",
      "Fresh release: engines still updating"
    ]
  },
  "gemma_4_12b": {
    "tasks": [
      "multimodal",
      "chat"
    ],
    "summary": "Compact multimodal Gemma 4: vision and text, 256K context, fits a single consumer GPU.",
    "pros": [
      "About 8-10 GB VRAM at 4-bit",
      "Vision with long 256K context",
      "Apache-2.0 license"
    ],
    "cons": [
      "Large head_dim inflates the KV cache",
      "Trails 31B in quality",
      "Tooling ecosystem not settled yet"
    ]
  },
  "ornith_1_5_122b": {
    "tasks": [
      "chat"
    ],
    "summary": "Large dense Ornith 1.5 model: 122B parameters, MIT license, 256K context. A niche player with strong points.",
    "pros": [
      "MIT license: fully free to use",
      "256K context window",
      "Dense quality for complex tasks"
    ],
    "cons": [
      "Dense 122B: 65+ GB VRAM at 4-bit",
      "Niche model: few tools and quantizations",
      "Slow inference due to dense architecture"
    ]
  },
  "dspark-draft-qwen3-8b": {
    "tasks": [
      "draft"
    ],
    "summary": "An EAGLE-style draft model for speculative decoding of Qwen3-8B. Speeds up the target model by drafting tokens.",
    "pros": [
      "Tiny: fractions of a GB VRAM on top of the target",
      "Noticeable generation speedup",
      "MIT license"
    ],
    "cons": [
      "Works only paired with Qwen3-8B",
      "Engine must support speculative decoding",
      "Gains vanish when prediction accuracy is low"
    ]
  },
  "dspark-draft-llama-3.1-8b": {
    "tasks": [
      "draft"
    ],
    "summary": "An EAGLE-style draft for speculative decoding of Llama 3.1 8B. Speeds up generation without quality loss.",
    "pros": [
      "Tiny: fractions of a GB VRAM on top of the target",
      "Noticeable generation speedup",
      "MIT license"
    ],
    "cons": [
      "Works only paired with Llama 3.1 8B",
      "Engine must support speculative decoding",
      "Gains vanish when prediction accuracy is low"
    ]
  },
  "dspark-draft-deepseek-v4-flash": {
    "tasks": [
      "draft"
    ],
    "summary": "DSpark draft model for speculative decoding of DeepSeek V4-Flash. Supports contexts up to 1M tokens.",
    "pros": [
      "Small: about 1B parameters",
      "Speeds up inference of a heavy MoE model",
      "Context up to 1M tokens"
    ],
    "cons": [
      "Tied to DeepSeek V4-Flash",
      "Needs speculative decoding support",
      "MLA target requires a compatible engine"
    ]
  },
  "dspark-draft-kimi-k3": {
    "tasks": [
      "draft"
    ],
    "summary": "DSpark draft for speculative decoding of Kimi K3. Mirrors the target model's hybrid architecture.",
    "pros": [
      "Relatively small draft for a 2.8T giant",
      "Significant speedup for the target model",
      "MIT license"
    ],
    "cons": [
      "Tied only to Kimi K3",
      "Complex target: high engine requirements",
      "Speculative decoding stack is still fresh"
    ]
  },
  "qwen4_35b_a3b": {
    "tasks": [
      "chat",
      "reasoning"
    ],
    "summary": "Experimental Qwen4 MoE: 35B total, 3B active, hybrid linear attention and context up to 1M tokens.",
    "pros": [
      "Hybrid attention: fast long context",
      "3B active: high generation speed",
      "Apache-2.0 license"
    ],
    "cons": [
      "35B weights: about 20 GB VRAM at 4-bit",
      "Fresh architecture: engines need updates",
      "Experimental model: bugs possible"
    ]
  },
  "gemma_4_26b_a4b": {
    "tasks": [
      "multimodal",
      "chat"
    ],
    "summary": "Gemma 4 MoE variant: 26B total, 4B active, vision and sliding-window attention for long context.",
    "pros": [
      "4B active: fast generation",
      "Vision with 256K context",
      "Apache-2.0 license"
    ],
    "cons": [
      "26B weights: about 15 GB VRAM at 4-bit",
      "Tooling ecosystem not settled yet",
      "Trails the dense 31B in quality"
    ]
  },
  "gigachat3_lightning": {
    "tasks": [
      "chat"
    ],
    "summary": "Sber's lightweight GigaChat 3 MoE: 10B total, 1.8B active, strong Russian, 256K context.",
    "pros": [
      "Excellent Russian language support",
      "1.8B active: very fast generation",
      "MIT license"
    ],
    "cons": [
      "Weak English and code versus global models",
      "MLA cache: engine must support MLA",
      "Full 256K context unrealistic on a small GPU"
    ]
  },
  "gigachat3_1_ultra": {
    "tasks": [
      "chat",
      "reasoning"
    ],
    "summary": "Sber's flagship GigaChat 3.1 MoE: 702B total, 36B active, Russian language and 256K context.",
    "pros": [
      "One of the best open models for Russian",
      "MIT license with fp8, bf16 and GGUF releases",
      "256K context"
    ],
    "cons": [
      "702B weights: hundreds of GB, server class",
      "Trails global flagships in English and code"
    ]
  },
  "gigachat3_5_ultra": {
    "tasks": [
      "chat",
      "reasoning"
    ],
    "summary": "GigaChat 3.5 Ultra MoE: 432B total, 28B active, GatedDeltaNet and MLA hybrid, with a reasoning variant.",
    "pros": [
      "Hybrid attention saves the KV cache",
      "Strong Russian and MIT license",
      "Reasoning variant for complex tasks"
    ],
    "cons": [
      "432B weights: 220+ GB in fp8",
      "Fresh architecture: engine support needed",
      "Niche ecosystem around Sber models"
    ]
  },
  "gigachat4_708b_a41b": {
    "tasks": [
      "chat",
      "reasoning",
      "agents"
    ],
    "summary": "GigaChat 4 flagship: 708B total, 41B active, hybrid attention with sparse indexing and 1M context.",
    "pros": [
      "1M context with sparse-indexed MLA",
      "MIT license with bf16 releases",
      "MTP head and DFlash2 drafter speed up inference"
    ],
    "cons": [
      "708B weights: hundreds of GB of memory",
      "Fresh release: support only starting to appear",
      "Russian-centric: weaker English"
    ]
  },
  "gigachat4_37b_a4b": {
    "tasks": [
      "chat",
      "reasoning"
    ],
    "summary": "Compact GigaChat 4 MoE: 37B total, 4B active, 1M context. Non-commercial license.",
    "pros": [
      "4B active: fast generation",
      "1M context with hybrid attention",
      "Strong Russian language"
    ],
    "cons": [
      "Non-commercial license: not allowed in products",
      "37B weights: about 20 GB VRAM at 4-bit",
      "Weaker than bigger GigaChat models on hard tasks"
    ]
  },
  "qwen3-embedding-0.6b": {
    "tasks": [
      "embeddings"
    ],
    "summary": "Compact Qwen3 embedding model at 0.6B: multilingual, for search and RAG on modest hardware.",
    "pros": [
      "Tiny: runs on CPU",
      "Multilingual, including Russian",
      "Good quality for its size"
    ],
    "cons": [
      "Trails the 8B variant in search accuracy",
      "Context capped at about 32K tokens"
    ]
  },
  "qwen3-embedding-8b": {
    "tasks": [
      "embeddings"
    ],
    "summary": "Top-tier Qwen3 8B embedding model: high-quality multilingual search and RAG.",
    "pros": [
      "Among the best open embedding qualities",
      "Multilingual and long-document friendly",
      "Supported by sentence-transformers and vLLM"
    ],
    "cons": [
      "8B: needs a GPU with 16+ GB VRAM for speed",
      "Heavier on memory than the 0.6B variant"
    ]
  },
  "bge-m3": {
    "tasks": [
      "embeddings"
    ],
    "summary": "Popular multilingual BAAI embedding model: dense, sparse and ColBERT vectors in one model.",
    "pros": [
      "Hybrid search: dense, sparse and ColBERT",
      "100+ languages including Russian",
      "Wide framework support"
    ],
    "cons": [
      "Aging model: quality trails newer ones",
      "ColBERT mode demands lots of memory",
      "Context capped at 8K tokens"
    ]
  },
  "e5-large-v2": {
    "tasks": [
      "embeddings"
    ],
    "summary": "Microsoft's classic 0.3B English embedding model: a baseline for semantic search.",
    "pros": [
      "Lightweight: runs even on CPU",
      "Simple integration via sentence-transformers",
      "Time-tested classic"
    ],
    "cons": [
      "English only: weak in Russian",
      "512-token context",
      "Outdated versus newer embeddings"
    ]
  },
};

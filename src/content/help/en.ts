import type { HelpContent } from './types';

export const helpEn: HelpContent = {
  title: 'User help',
  subtitle: 'Selection and deployment guides, glossary and FAQ',
  searchPlaceholder: 'Search the help…',
  noResults: 'Nothing found. Try a different query.',
  backToCalc: '← Back to the calculator',
  close: 'Close',
  copyCommand: 'Copy',
  copied: 'Copied',
  resultsCount: (count: number) => `Sections found: ${count}`,
  sections: [
    {
      id: 'models',
      title: 'Model catalog',
      intro: 'Model directions, pros and cons, links and open benchmarks; filters and comparison.',
      interactive: true,
      entries: [],
    },
    {
      id: 'choose',
      title: 'How to choose',
      intro: 'Short answers to the questions that arise before the first calculation.',
      entries: [
        {
          id: 'modes',
          title: 'Mode A or mode B?',
          blocks: [
            {
              type: 'p',
              text: 'Mode A ("From hardware to model") fits when you already have a machine with specific GPUs: the calculator walks through the catalog of models and shows which ones fit your configuration at which quantization, plus how many parallel requests the setup can hold.',
            },
            {
              type: 'p',
              text: 'Mode B ("From model to hardware") works the other way around: pick a model, context, number of users and target speed, and the calculator suggests three GPU configurations — minimal (cheaper), optimal (price/speed balance) and maximal (headroom for growth).',
            },
            {
              type: 'list',
              items: [
                'Have hardware and want to know what it can run — mode A.',
                'Have a target model and need to know what hardware to buy — mode B.',
                'The modes do not conflict: results and form state of each mode are stored separately.',
              ],
            },
            {
              type: 'note',
              text: 'The "Share" button copies a link that preserves the mode, all form parameters and the UI language — the recipient opens exactly your configuration.',
            },
          ],
        },
        {
          id: 'vram',
          title: 'How VRAM demand is calculated',
          blocks: [
            {
              type: 'p',
              text: 'Total memory consists of five parts. Model weights: params_total_b × bytes_per_param × 1.05 — the 1.05 factor covers embeddings, norms and metadata. For MoE models the total parameter count is always used, not the active one.',
            },
            {
              type: 'p',
              text: 'KV cache: 2 × n_layers × n_kv_heads × head_dim × kv_bytes per token, multiplied by context and number of users. The factor 2 is the K and V pair. Geometry comes from the model config.json in the catalog.',
            },
            {
              type: 'p',
              text: 'Then overheads are added: 1.5 GB CUDA context per GPU plus engine overhead (~1.5 GB), and workspace — 5% of the usable VRAM pool. The usable pool is physical VRAM × the engine util target (0.9 for vLLM/TGI/Basalt, 0.95 for llama.cpp).',
            },
            {
              type: 'p',
              text: 'With multiple GPUs the weights and KV pool are split across cards (tensor parallel or layer-split), plus an NCCL buffer: 0.5 GB for PCIe and 0.75 GB for NVLink/Infinity Fabric.',
            },
          ],
        },
        {
          id: 'quant',
          title: 'Which quantization is better',
          blocks: [
            {
              type: 'p',
              text: 'Quantization reduces bytes per parameter at the cost of a small quality loss. There is no universal answer — only trade-offs:',
            },
            {
              type: 'table',
              head: ['Quantization', 'Bytes/param', 'When to pick'],
              rows: [
                ['FP16/BF16', '2.0', 'Reference quality; maximum accuracy when VRAM allows'],
                ['FP8/INT8', '1.0', 'Nearly lossless; modern servers vLLM/SGLang'],
                ['AWQ/GPTQ 4-bit', '0.55', 'Good balance for 7–70B models on 1–2 GPUs'],
                ['GGUF Q4_K_M', '0.55', 'De facto standard for local inference (llama.cpp)'],
                ['GGUF Q8_0', '1.06', 'Minimal loss in the GGUF format'],
                ['GGUF Q3_K_M', '0.43', 'Aggressive: noticeable degradation, only if nothing else fits'],
                ['NVFP4/MXFP4', '0.56', 'Native 4-bit Blackwell format for the Basalt engine'],
              ],
            },
            {
              type: 'note',
              text: 'The KV cache is quantized separately from weights (kv_bytes_per_elem): with FP8/INT8 it can also be 1-byte, other formats use 2 bytes. This saves a lot of memory on long contexts.',
            },
          ],
        },
        {
          id: 'moe',
          title: 'Dense vs MoE: what is the difference',
          blocks: [
            {
              type: 'p',
              text: 'A dense model uses all parameters on every token. MoE (mixture-of-experts) contains many "experts", but only a fraction is activated per token: for example, a "30B-A3B" model has 30B parameters total and 3B active.',
            },
            {
              type: 'list',
              items: [
                'Memory: MoE needs VRAM/RAM for ALL parameters (experts must be stored in full).',
                'Speed: MoE decode is determined by active parameters, so MoE is often faster than dense at equal quality.',
                'In the calculator MoE models are marked and show both numbers: total and active.',
              ],
            },
            {
              type: 'note',
              text: 'Thanks to MoE experts, the Basalt engine can place experts that do not fit in VRAM into system RAM — a hybrid placement mode rather than classic layer offload.',
            },
          ],
        },
        {
          id: 'multi-gpu',
          title: 'Why multiple GPUs and what TP is',
          blocks: [
            {
              type: 'p',
              text: 'Tensor parallel (TP) splits weights and computation across cards: each GPU stores a part of the model. This lets you run models that do not fit on one card and speeds up decode when the interconnect is fast.',
            },
            {
              type: 'table',
              head: ['Interconnect', 'TP speed factor', 'NCCL buffer'],
              rows: [
                ['1 GPU', '—', 'none'],
                ['Unified memory (GB10 etc.)', '1.0', 'none'],
                ['NVLink / Infinity Fabric', '0.65', '0.75 GB'],
                ['PCIe', '0.35 (TP engines), 0.85 (llama.cpp layer-split)', '0.5 GB'],
              ],
            },
            {
              type: 'list',
              items: [
                'TP is only available for engines with supports_tp (vLLM, SGLang, TGI, Basalt); llama.cpp uses layer-split.',
                'All cards in a configuration must be the same model: the calculation uses the minimum VRAM and total bandwidth.',
                'Without NVLink, PCIe TP is often better replaced with a more aggressive quantization — the calculator shows this in recommendations.',
              ],
            },
          ],
        },
        {
          id: 'speed',
          title: 'Where the speed estimate comes from',
          blocks: [
            {
              type: 'p',
              text: 'Decode (token generation) is memory-bandwidth-bound: estimate = (total GPU bandwidth × TP factor × efficiency) / (active bytes per token). For dense models active bytes = all weights; for MoE — only active parameters.',
            },
            {
              type: 'p',
              text: 'Efficiency is conservative: 0.55 for a single GPU, 0.65 for an NVLink TP cluster, 0.4 for PCIe TP. The final tok/s is multiplied by batch efficiency (depends on parallel requests and the workload profile) and by offload/DSpark factors.',
            },
            {
              type: 'list',
              items: [
                'The workload profile sets the target speed: chat 15, RAG 25, code 20, batch 40 tok/s per sequence.',
                'DSpark (speculative decoding) gives +30% speed in llama.cpp and +50% in vLLM/SGLang/Basalt when a draft model is available.',
                'Per-request and total tok/s are shown separately: total grows with the number of parallel requests.',
              ],
            },
          ],
        },
        {
          id: 'offload',
          title: 'What RAM offload is',
          blocks: [
            {
              type: 'p',
              text: 'Offload means placing part of the model weights in system RAM when they do not fit in VRAM. The calculator allows offload only for engines with offload_supported (llama.cpp, Basalt, Strata): up to 50% of weights, and for MoE models up to 90% of expert weights (the dense part always stays on the GPU).',
            },
            {
              type: 'list',
              items: [
                'llama.cpp offloads whole layers (-ngl N): speed drops proportionally to the offloaded weight share.',
                'Basalt, Strata and llama.cpp (--n-cpu-moe) place only MoE expert tensors in RAM while keeping the dense part on the GPU — cheaper speed-wise than layer offload.',
                'For configurations with a target speed the calculator builds in extra offload headroom.',
                'Required RAM is shown in results: at least 1.3× of the offloaded weight volume plus 6 GB.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'deploy',
      title: 'How to deploy',
      intro:
        'All six catalog engines expose an OpenAI-compatible API: any client that talks to OpenAI connects unchanged. Below are typical launch commands and the mapping between flags and calculator fields.',
      entries: [
        {
          id: 'vllm',
          title: 'vLLM',
          blocks: [
            {
              type: 'p',
              text: 'vLLM is a server engine for GPU clusters: PagedAttention, continuous batching, tensor parallel. Install with uv pip install vllm. The server listens on port 8000 by default.',
            },
            {
              type: 'code',
              lang: 'bash',
              code: '# Single GPU\nvllm serve Qwen/Qwen3-32B --max-model-len 32768\n\n# Tensor parallel on 4 GPUs\nvllm serve Qwen/Qwen3-32B --tensor-parallel-size 4 \\\n  --max-model-len 32768 --gpu-memory-utilization 0.9\n\n# Sanity check\ncurl http://localhost:8000/v1/models',
            },
            {
              type: 'table',
              head: ['vLLM flag', 'Calculator field'],
              rows: [
                ['--tensor-parallel-size N', 'GPU count (mode A/B, TP)'],
                ['--max-model-len N', 'Context (tokens)'],
                ['--gpu-memory-utilization 0.9', 'Engine util target (0.9 by default)'],
                ['--quantization awq|gptq|fp8', 'Quantization'],
                ['--api-key / VLLM_API_KEY', 'API access (optional)'],
              ],
            },
            {
              type: 'note',
              text: 'vLLM reserves memory for CUDA graphs and activations upfront — in the calculator this is the 1.5 GB per-GPU overhead. DSpark is supported (supports_dspark: true).',
            },
          ],
        },
        {
          id: 'llama-cpp',
          title: 'llama.cpp',
          blocks: [
            {
              type: 'p',
              text: 'llama.cpp is a lightweight engine for GGUF quantizations: runs on CPU, CUDA, ROCm, Metal. Server binary: llama-server. Default port is 9931.',
            },
            {
              type: 'code',
              lang: 'bash',
              code: '# Run with all layers on GPU\nllama-server -m model-Q4_K_M.gguf \\\n  --host 0.0.0.0 --port 9931 \\\n  -ngl 99 -c 8192 -np 4\n\n# Partial offload: 30 layers on GPU, the rest in RAM\nllama-server -m model.gguf -ngl 30 -c 8192\n\n# DSpark: draft model for speculative decoding\nllama-server -m model.gguf -md draft.gguf -ngl 99',
            },
            {
              type: 'table',
              head: ['llama-server flag', 'Calculator field'],
              rows: [
                ['-ngl N', 'Layers on GPU (offload to RAM — the rest)'],
                ['-c N', 'Context (tokens)'],
                ['-np N', 'Parallel slots = users'],
                ['-md draft.gguf', 'DSpark (draft model)'],
                ['--jinja', 'Model chat template'],
              ],
            },
            {
              type: 'note',
              text: 'Layer-split across several GPUs is enabled automatically with -ngl and multiple cards; no NCCL buffer is added in that case. Util target defaults to 0.95.',
            },
          ],
        },
        {
          id: 'tgi',
          title: 'TGI (Text Generation Inference)',
          blocks: [
            {
              type: 'note',
              text: 'TGI is in maintenance mode: the project mainly accepts bug fixes. For new deployments Hugging Face recommends vLLM, SGLang or llama.cpp. TGI is kept in the calculator for existing installations.',
            },
            {
              type: 'code',
              lang: 'bash',
              code: '# Docker (port 8080)\ndocker run --gpus all --shm-size 1g -p 8080:80 \\\n  -v $PWD/data:/data \\\n  ghcr.io/huggingface/text-generation-inference:3.3.5 \\\n  --model-id meta-llama/Llama-3.1-8B-Instruct\n\n# Local run\ntext-generation-launcher --model-id mistralai/Mistral-7B-Instruct-v0.2 --quantize',
            },
            {
              type: 'list',
              items: [
                'Gated models require HF_TOKEN (environment variable or -e HF_TOKEN=... in docker run).',
                '--shm-size 1g is needed for NCCL with tensor parallel.',
                'The Messages API (/v1/chat/completions) is compatible with OpenAI Chat Completions.',
                'DSpark is not supported (supports_dspark: false).',
              ],
            },
          ],
        },
        {
          id: 'sglang',
          title: 'SGLang',
          blocks: [
            {
              type: 'p',
              text: 'SGLang is a server with Paged KV cache and RadixAttention, optimized for agentic workloads and large batches. Install with uv pip install --prerelease=allow sglang. Examples use port 30000.',
            },
            {
              type: 'code',
              lang: 'bash',
              code: '# Launch a model\nsglang serve Qwen/Qwen3-0.6B --host 0.0.0.0 --port 30000\n\n# Tensor parallel on 2 GPUs\nsglang serve meta-llama/Llama-3.1-8B-Instruct --tp 2 --port 30000\n\n# Docker\ndocker run --rm --gpus all --ipc=host -p 30000:30000 \\\n  lmsysorg/sglang:latest \\\n  sglang serve MODEL_PATH --host 0.0.0.0 --port 30000',
            },
            {
              type: 'table',
              head: ['SGLang flag', 'Calculator field'],
              rows: [
                ['--tp N', 'GPU count (tensor parallel)'],
                ['--context-length N', 'Context (tokens)'],
                ['--mem-fraction-static ~0.9', 'Engine util target'],
              ],
            },
            {
              type: 'note',
              text: 'A ~10% VRAM reserve is built into the engine overhead. DSpark is supported. Ready-made commands for specific hardware live in the SGLang Cookbook.',
            },
          ],
        },
        {
          id: 'basalt',
          title: 'Basalt',
          blocks: [
            {
              type: 'p',
              text: 'Basalt is a local engine for Blackwell-architecture GPUs (sm_120) on Linux and Windows x64, plus DGX Spark (GB10). It works with NVFP4/MXFP4 packs; whatever does not fit in VRAM (MoE experts) is placed in system RAM. The server speaks the OpenAI and Anthropic APIs.',
            },
            {
              type: 'list',
              items: [
                'Version-2 configuration format: defines the model, quantization pack and server parameters.',
                'gpu-mode: peer or split — placement across multiple cards (up to 4–8).',
                'max-context defaults to 8192 — set it explicitly if you need a long context.',
                'resident-experts: which MoE experts stay in VRAM, the rest live in RAM.',
                'The API key is passed only via command-line arguments, not through the config.',
                'DSpark/DFlash drafters are built into the package.',
              ],
            },
            {
              type: 'note',
              text: 'In the calculator Basalt requires Blackwell-architecture GPUs (the arch field): choosing a different architecture makes Mode A show an incompatibility warning. Util target 0.9, MoE expert offload to RAM is allowed.',
            },
          ],
        },
        {
          id: 'strata',
          title: 'Strata',
          blocks: [
            {
              type: 'p',
              text: 'Strata is a MoE-specialized engine with GGUF packs: three-tier offload VRAM → RAM → NVMe and cross-vendor support (NVIDIA RTX 20–50, AMD via HIP, Intel Arc on Linux, Apple Silicon). The server speaks the OpenAI and Anthropic APIs; MTP speculative decoding is built into the packs. Basalt is a community fork of Strata tuned for RTX 50.',
            },
            {
              type: 'code',
              lang: 'bash',
              code: '# Interactive launch: downloads the engine and the model by itself\nstrata launch\n\n# Unattended: your own GGUF, parallelism, no TUI\nstrata launch --model-path model-Q4_K_M.gguf --parallel 4 --yes --no-tui\n\n# Multiple cards (MoE expert placement)\nstrata launch --model-path model.gguf --gpu 0,1',
            },
            {
              type: 'table',
              head: ['Strata flag', 'Calculator field'],
              rows: [
                ['--model-path FILE', 'Model GGUF file (quantization)'],
                ['--parallel N', 'Users'],
                ['--gpu 0,1,…', 'GPU count (MoE experts)'],
                ['--context 32k|64k|128k', 'Context (presets)'],
              ],
            },
            {
              type: 'note',
              text: 'Of the three offload tiers, the calculator models two (VRAM → RAM); the NVMe tier is not accounted for — the estimate is conservative. Speed uses the common catalog formula: Strata MoE bonus and MTP are not modeled. DSpark is not supported (supports_dspark: false). Util target 0.95, RAM offload is allowed.',
            },
          ],
        },
      ],
    },
    {
      id: 'glossary',
      title: 'Glossary',
      intro: 'Terms used in the calculator and its results.',
      entries: [
        {
          id: 'vram',
          title: 'VRAM',
          blocks: [
            { type: 'p', text: 'GPU video memory. The primary resource for inference: weights, KV cache and service structures live there. The calculator uses the usable pool: physical VRAM × the engine util target.' },
          ],
        },
        {
          id: 'kv-cache',
          title: 'KV cache',
          blocks: [
            { type: 'p', text: 'Key/value attention cache: key and value vectors of every layer are stored for each context token. It grows linearly with context and number of users. Formula: 2 × n_layers × n_kv_heads × head_dim × kv_bytes per token.' },
          ],
        },
        {
          id: 'context',
          title: 'Context window',
          blocks: [
            { type: 'p', text: 'The maximum number of tokens (prompt + reply) a model can process at once. Models range from 4K to 1M+; in the catalog this is the max_context field. Context directly determines the KV cache size.' },
          ],
        },
        {
          id: 'weights',
          title: 'Model weights',
          blocks: [
            { type: 'p', text: 'The neural network parameter matrices. Memory size = parameter count × bytes per parameter × 1.05 (factor for embeddings and metadata). For MoE it is calculated over all parameters.' },
          ],
        },
        {
          id: 'quantization',
          title: 'Quantization',
          blocks: [
            { type: 'p', text: 'Compressing weights to fewer bits (FP8, INT8, 4-bit etc.) with a small quality loss. Determines bytes_per_param in the calculations. The KV cache is quantized separately (kv_bytes_per_elem).' },
          ],
        },
        {
          id: 'gguf',
          title: 'GGUF',
          blocks: [
            { type: 'p', text: 'File format for llama.cpp and compatible engines: weights, metadata and tokenizer in one file. Quant names are Q4_K_M, Q8_0 etc. The catalog has a "gguf" quantization group.' },
          ],
        },
        {
          id: 'gqa',
          title: 'GQA / MQA (n_kv_heads)',
          blocks: [
            { type: 'p', text: 'Grouped/multi-query attention: models usually have fewer KV heads than attention heads (n_kv_heads < n_heads). This shrinks the KV cache many times over. MLA (DeepSeek) uses n_kv_heads = 1 with a non-standard head_dim (576) — both conventions are supported by the catalog.' },
          ],
        },
        {
          id: 'head-dim',
          title: 'head_dim',
          blocks: [
            { type: 'p', text: 'The dimension of a single attention head. In the KV formula it is multiplied by n_layers and n_kv_heads. Taken from the model config.json, not derived from the model size.' },
          ],
        },
        {
          id: 'moe',
          title: 'MoE (mixture-of-experts)',
          blocks: [
            { type: 'p', text: 'An architecture where FFN layers are replaced by a set of experts and only a fraction is activated per token. Catalog MoE models have moe: true and two parameter numbers: total (memory) and active (speed).' },
          ],
        },
        {
          id: 'active-params',
          title: 'Active parameters',
          blocks: [
            { type: 'p', text: 'The number of parameters used per token. For dense models it equals total; for MoE it is much smaller (e.g. 3B for a "30B-A3B" model). Decode speed is calculated from active parameters.' },
          ],
        },
        {
          id: 'prefill',
          title: 'Prefill and decode',
          blocks: [
            { type: 'p', text: 'The two generation phases. Prefill processes the whole prompt in parallel (compute-bound). Decode produces one token per step (memory-bandwidth-bound). The calculator estimates decode speed.' },
          ],
        },
        {
          id: 'tok-s',
          title: 'tok/s',
          blocks: [
            { type: 'p', text: 'Tokens per second. Results show it separately: "per request" (tokPerSeq) and "total" (totalTokS) accounting for parallel requests and batch efficiency.' },
          ],
        },
        {
          id: 'ttft',
          title: 'TTFT / first-token latency',
          blocks: [
            { type: 'p', text: 'Time To First Token — the time until the first generated token, determined by prompt length (prefill). It is not modeled explicitly: the estimates refer to decode speed.' },
          ],
        },
        {
          id: 'tp',
          title: 'Tensor parallel (TP)',
          blocks: [
            { type: 'p', text: 'Splitting weights and computation across several GPUs within a single layer. Requires a fast interconnect (NVLink preferred over PCIe). The engine supports_tp flag.' },
          ],
        },
        {
          id: 'layer-split',
          title: 'Layer-split (PP-style)',
          blocks: [
            { type: 'p', text: 'Distributing model layers across GPUs without per-layer all-reduce — this is how llama.cpp works (-ngl with multiple cards). It scales better than PCIe TP: factor 0.85 instead of 0.35.' },
          ],
        },
        {
          id: 'nccl',
          title: 'NCCL',
          blocks: [
            { type: 'p', text: 'NVIDIA collective-operations library for inter-process communication (all-reduce under TP). In the calculations it is accounted as a 0.5 GB (PCIe) or 0.75 GB (NVLink/Infinity Fabric) buffer when gpu_count > 1 and supports_tp.' },
          ],
        },
        {
          id: 'nvlink',
          title: 'NVLink / Infinity Fabric',
          blocks: [
            { type: 'p', text: 'High-speed GPU interconnects (NVIDIA NVLink, AMD Infinity Fabric). They determine the TP factor and NCCL buffer in the calculations. In the catalog — the GPU interconnect field.' },
          ],
        },
        {
          id: 'offload',
          title: 'Offload',
          blocks: [
            { type: 'p', text: 'Placing part of the model in system RAM instead of VRAM. Allowed only for engines with offload_supported (llama.cpp, Basalt, Strata): up to 50% of weights, and for MoE up to 90% of expert weights. Reduces speed proportionally to the offloaded share.' },
          ],
        },
        {
          id: 'dspark',
          title: 'DSpark / speculative decoding',
          blocks: [
            { type: 'p', text: 'Speculative decoding: a small draft model proposes several tokens and the big model verifies them in a batch. In the calculator — the useDSpark flag with factors 1.3× (llama.cpp) / 1.5× (other supports_dspark engines). Requires a draft model from the catalog.' },
          ],
        },
        {
          id: 'batching',
          title: 'Continuous batching',
          blocks: [
            { type: 'p', text: 'Processing requests in batches with new requests inserted without waiting for the batch to end — the standard for vLLM/SGLang/TGI. Reflected via maxParallel (how many parallel requests the KV pool holds) and profile-based batch efficiency.' },
          ],
        },
        {
          id: 'rocm-xpu',
          title: 'ROCm / XPU',
          blocks: [
            { type: 'p', text: 'Platforms for AMD GPUs (ROCm) and Intel (oneAPI/XPU). In the catalog — the rocm_support and xpu_support GPU flags. The calculator accounts for them when picking configurations.' },
          ],
        },
        {
          id: 'util-target',
          title: 'Util target',
          blocks: [
            { type: 'p', text: 'The share of physical VRAM the engine treats as usable (0.5–1.0). Taken from the engine catalog entry by default: vLLM/TGI/Basalt — 0.9, llama.cpp — 0.95. The remainder is driver and fragmentation headroom.' },
          ],
        },
      ],
    },
    {
      id: 'faq',
      title: 'FAQ',
      intro: 'Frequent questions about the calculator and catalog data.',
      entries: [
        {
          id: 'not-fit',
          title: 'The model does not fit — what should I do?',
          blocks: [
            {
              type: 'list',
              items: [
                'Reduce the context: the KV cache grows linearly with it.',
                'Pick a lighter quantization (Q4_K_M instead of Q8_0, FP8 instead of FP16).',
                'Add GPUs: in mode B the calculator shows the minimal fitting configuration.',
                'For llama.cpp/Basalt/Strata — offload to RAM (up to 50% of weights; for MoE up to 90% of expert weights) at the cost of speed.',
                'Pick a MoE model with the same active parameters: it is faster at lower compute.',
              ],
            },
            { type: 'p', text: 'In mode B results with IMPOSSIBLE status the calculator shows what can be changed and offers ready form patches (one click).' },
          ],
        },
        {
          id: 'more-vram',
          title: 'Why does it need more VRAM than the card has?',
          blocks: [
            {
              type: 'p',
              text: 'The calculator adds service overhead to weights and KV cache: 1.5 GB CUDA context per GPU, engine overhead (~1.5 GB), 5% workspace and an NCCL buffer for multi-GPU. This is a realistic estimate: engines really do reserve this memory at startup.',
            },
          ],
        },
        {
          id: 'no-nvlink',
          title: 'Can TP run on cards without NVLink?',
          blocks: [
            {
              type: 'p',
              text: 'Yes, over PCIe, but with a 0.35 speed factor and a 0.5 GB NCCL buffer. Often better: one card with a more aggressive quantization, or llama.cpp with layer-split (0.85). The calculator shows this in recommendations and the pcieNoNvlink warning.',
            },
          ],
        },
        {
          id: 'impossible',
          title: 'What does IMPOSSIBLE mean?',
          blocks: [
            {
              type: 'p',
              text: 'Mode B result status: no configuration from the GPU catalog satisfies the constraints (fits in VRAM, holds the context and user count, reaches the target speed). The calculator shows the minimal possible configuration (if any) and recommendations: reduce context or quantization, or add GPUs.',
            },
          ],
        },
        {
          id: 'amd-intel',
          title: 'Is there AMD and Intel GPU support?',
          blocks: [
            {
              type: 'p',
              text: 'Each catalog GPU has rocm_support (AMD) and xpu_support (Intel Arc) flags. The llama.cpp, SGLang and vLLM engines have backends for these platforms. Basalt works only on NVIDIA Blackwell. When picking configurations the calculator filters cards by engine compatibility.',
            },
          ],
        },
        {
          id: 'accuracy',
          title: 'How accurate are the estimates?',
          blocks: [
            {
              type: 'p',
              text: 'This is an estimation calculator: the formulas are conservative (checked by invariants in tests), but the real result depends on the engine, versions and load. All assumptions are documented in ASSUMPTIONS.md, data sources in DATA_SOURCES.md. Speed is shown with a ±30% range (tokPerSeqMin/Max).',
            },
          ],
        },
        {
          id: 'share',
          title: 'How do I share a configuration?',
          blocks: [
            {
              type: 'p',
              text: 'The "Share" button in the header copies a link with parameters: mode, GPU/model, quantization, context, users, profile, DSpark and language (?lang=ru|en). The link works without a backend — all state travels in the URL. Unknown parameters are ignored automatically.',
            },
          ],
        },
        {
          id: 'data',
          title: 'Where does the data come from and how do I update it?',
          blocks: [
            {
              type: 'p',
              text: 'The catalog (GPUs, models, engines, quants, CPUs) lives in data/*.json and is validated with JSON schemas (npm run validate:data). Sources and update rules are described in DATA_SOURCES.md. The catalog version and collection date are shown in the footer; the formula version is in ASSUMPTIONS.md (calc v1.0).',
            },
          ],
        },
      ],
    },
  ],
};
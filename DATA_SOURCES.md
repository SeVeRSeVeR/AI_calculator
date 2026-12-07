# DATA_SOURCES

Источники и методика формирования каталога. Версия каталога: **2026.12**. Дата сбора: **2026-12-07**. Валюта цен: **USD**.

Каталог статичен и не обновляется автоматически. Перед использованием в реальном проекте проверяйте актуальность цен, доступности и характеристик.

## Методика

1. **GPU.** VRAM, пропускная способность памяти, TDP, интерконнект и форм-фактор — из официальных страниц продуктов и datasheet производителя. Для потребительских карт приоритет у спецификации NVIDIA/AMD; для датацентровых — у datasheet NVIDIA/AMD. Цены — ориентировочные розничные или уличные предложения на дату сбора (Newegg, Amazon, B&H, Micro Center, специализированные реселлеры). Цена не включает налоги, доставку, шасси и опцию NVLink. Поле `arch` указывает архитектуру GPU (ampere/ada/hopper/blackwell, rdna3/rdna4, cdna3/cdna4, apple_silicon, battlemage); оно нужно движкам с `requires_arch` (например, Basalt требует Blackwell).
2. **Модели.** `params_total_b`, `params_active_b`, `n_layers`, `n_kv_heads`, `head_dim`, `max_context` — из `config.json` репозитория модели на Hugging Face. Для MoE `params_active_b` — сумма активных экспертов на токен, а не среднее по всем экспертам. Для MLA-моделей используются эффективные `n_kv_heads`/`head_dim` (см. `ASSUMPTIONS.md`).
3. **Квантизации.** `bytes_per_param` — эффективные байты на параметр, включая служебные шкалы, группы и упаковку. Для GGUF — типичные значения из карточек квантования и практики llama.cpp, а не теоретическая битность. Для NVFP4/MXFP4 — 0.56 байта/параметр (4-битные mantissa + масштабы блоков + упаковочные оверхеды).
4. **Движки.** `overhead_gb`, `default_util_target`, поддержка TP и offload — из документации движков и практики эксплуатации. Значения консервативные. `requires_arch` — минимально требуемая архитектура GPU.
5. **CPU.** Ядра, линии PCIe, TDP и цена — из спецификаций Intel/AMD. Число линий указано для типичной платформы; фактическое зависит от чипсета, материнской платы и конфигурации PCIe-слотов.
6. **Цены.** Округлены до реалистичного ориентира. Не являются офертой. Для датацентровых ускорителей цена за карту может сильно отличаться от контрактной.

## GPU (30 записей)

| id | Модель | VRAM, ГБ | Bandwidth, ГБ/с | TDP, Вт | Интерконнект | Архитектура | Класс | Цена, USD | Примечание |
| --- | --- | ---: | ---: | ---: | --- | --- | --- | ---: | --- |
| rtx_3070_ti | GeForce RTX 3070 Ti | 8 | 608 | 220 | PCIe | ampere | consumer | 700 | Ampere: FP8 нет (только INT8/Tensor Float-32); GDDR6, 256-bit. |
| rtx5090 | GeForce RTX 5090 | 32 | 1792 | 575 | PCIe | blackwell | consumer | 1999 | GDDR7, PCIe 5.0 x16, без NVLink. |
| rtx5080 | GeForce RTX 5080 | 16 | 960 | 360 | PCIe | blackwell | consumer | 999 | GDDR7, 256-bit. |
| rtx5070ti | GeForce RTX 5070 Ti | 16 | 896 | 300 | PCIe | blackwell | consumer | 749 | GDDR7, 256-bit. |
| rtx4090 | GeForce RTX 4090 | 24 | 1008 | 450 | PCIe | ada | consumer | 1599 | GDDR6X, без NVLink; TP только через PCIe. |
| rtx4080super | GeForce RTX 4080 SUPER | 16 | 736 | 320 | PCIe | ada | consumer | 999 | GDDR6X. |
| rtx3090 | GeForce RTX 3090 | 24 | 936 | 350 | PCIe | ampere | consumer | 1100 | GDDR6X, ветеран бюджетного инференса. |
| rtx3060 | GeForce RTX 3060 12GB | 12 | 360 | 170 | PCIe | ampere | consumer | 280 | Бюджетная карта для 7–8B в 4-bit. |
| rx7900xtx | Radeon RX 7900 XTX | 24 | 960 | 355 | PCIe | rdna3 | consumer | 900 | ROCm; поддержка зависит от версии драйвера. |
| rx9070xt | Radeon RX 9070 XT | 16 | 645 | 304 | PCIe | rdna4 | consumer | 599 | RDNA4, ROCm. |
| rtx_a6000 | RTX A6000 | 48 | 768 | 300 | PCIe | ampere | prosumer | 4500 | Ampere, GDDR6 ECC. NVLink Bridge опционален и в расчёте не учитывается. |
| l40s | L40S | 48 | 864 | 350 | PCIe | ada | prosumer | 8000 | Ada, GDDR6 ECC, без NVLink. |
| h100_sxm | H100 SXM | 80 | 3350 | 700 | NVLink | hopper | datacenter | 25000 | HBM3, NVLink 4, SXM-подключение. |
| h200_sxm | H200 SXM | 141 | 4800 | 700 | NVLink | hopper | datacenter | 32000 | HBM3e, NVLink. |
| b200_sxm | B200 SXM | 192 | 8000 | 1000 | NVLink | blackwell | datacenter | 40000 | HBM3e, NVLink 5; рекомендуется жидкостное охлаждение. |
| a100_sxm | A100 SXM 80GB | 80 | 2039 | 400 | NVLink | ampere | datacenter | 15000 | Ampere, HBM2e, NVLink 3. |
| mi300x | Instinct MI300X | 192 | 5300 | 750 | Infinity Fabric | cdna3 | datacenter | 20000 | HBM3, Infinity Fabric; ROCm. |
| mi325x | Instinct MI325X | 256 | 6000 | 1000 | Infinity Fabric | cdna3 | datacenter | 25000 | HBM3E, Infinity Fabric; ROCm. |
| dgx_spark | DGX Spark | 128 | 273 | 240 | Unified | blackwell | prosumer | 3999 | 128 GB unified LPDDR5X, 273 GB/s. Память общая с CPU. |
| mac_studio_m3_ultra | Mac Studio M3 Ultra 96GB | 96 | 819 | 270 | Unified | apple_silicon | prosumer | 7000 | Unified memory; llama.cpp/Metal. Доступны конфигурации до 512 GB. |
| rtx_pro_5000_bw_48 | RTX PRO 5000 Blackwell 48GB | 48 | 1344 | 300 | PCIe | blackwell | prosumer | 4000 | GDDR7, PCIe 5.0 x16, без NVLink. |
| rtx_pro_5000_bw_72 | RTX PRO 5000 Blackwell 72GB | 72 | 1344 | 300 | PCIe | blackwell | prosumer | — | GDDR7, PCIe 5.0 x16, без NVLink; розничная цена не объявлена. |
| rtx_pro_6000_bw_ws | RTX PRO 6000 Blackwell Workstation | 96 | 1792 | 600 | PCIe | blackwell | prosumer | 8565 | GDDR7, PCIe 5.0 x16, без NVLink; workstation-версия. |
| rtx_pro_6000_bw_maxq | RTX PRO 6000 Blackwell Max-Q | 96 | 1792 | 300 | PCIe | blackwell | prosumer | 8565 | GDDR7, PCIe 5.0 x16, без NVLink; Max-Q при 300 Вт. |
| rtx_5060_ti_16 | GeForce RTX 5060 Ti 16GB | 16 | 448 | 180 | PCIe | blackwell | consumer | 429 | GDDR7, PCIe 5.0 x16 (x8 электрически), без NVLink. |
| amd_r9700_pro | Radeon AI PRO R9700 | 32 | 640 | 300 | PCIe | rdna4 | prosumer | 1299 | GDDR6, PCIe 5.0 x16, RDNA 4; ROCm. |
| intel_arc_pro_b70 | Intel Arc Pro B70 | 32 | 512 | 250 | PCIe | battlemage | prosumer | — | GDDR6, PCIe 5.0 x16, Xe2; oneAPI/XPU, FP8 без аппаратного ускорения. |
| b300_sxm | B300 SXM | 288 | 8000 | 1400 | NVLink | blackwell | datacenter | 45000 | Blackwell Ultra: HBM3e 288 ГБ, NVLink 5, поддержка NVFP4/MXFP4; цена — оценка. Рекомендуется жидкостное охлаждение. |
| mi350x | Instinct MI350X | 288 | 8000 | 1000 | Infinity Fabric | cdna4 | datacenter | 25000 | CDNA4: HBM3e 288 ГБ, аппаратная поддержка FP4/FP6/FP8; ROCm. Цена — оценка. |
| rtx5070 | GeForce RTX 5070 | 12 | 672 | 250 | PCIe | blackwell | consumer | 549 | Blackwell: GDDR7, 192-bit. |

Примечания:

- Для RTX 5090 указана память GDDR7 и PCIe 5.0; NVLink отсутствует.
- Для consumer-карт `pcie_lanes = 16`, `slots = 2`; для датацентровых — форм-фактор SXM/OAM и NVLink.
- `bandwidth_source = "official"` у всех записей: использованы паспортные значения, а не измеренная пропускная способность.
- `rocm_support = true` для Radeon и Instinct; для NVIDIA — `false`.
- `xpu_support = true` для Intel Arc Pro B70 (oneAPI/XPU); для остальных карт поле отсутствует или `false`.
- RTX 5060 Ti 16GB использует PCIe 5.0 x8 электрически; в каталоге указано 16 линий для совместимости с остальными consumer-картами.
- Цены RTX PRO 5000 72GB и Intel Arc Pro B70 не зафиксированы официально на дату сбора и оставлены `null`; для расчёта БП и памяти цена не используется.
- Цены на H100/H200/B200/B300/A100/MI300X/MI325X/MI350X — ориентир за карту на вторичном/контрактном рынке; реальные цены зависят от объёма поставки и партнёра.
- DGX Spark и Mac Studio M3 Ultra помечены `unified_memory = true`. Их «VRAM» — общий пул unified memory, а не отдельная видеопамять.
- Архитектура `blackwell` у DGX Spark — это чип GB10 (Grace Blackwell).
- B300 SXM (Blackwell Ultra) и MI350X (CDNA4) — карты 288 ГБ; цены оценочные.
- Дубли `rtx_pro_6000_blackwell`, `rtx_5090`, `rtx_5080`, `rtx_5070_ti` удалены при ревизии: их роли выполняли `rtx_pro_6000_bw_ws`/`rtx_pro_6000_bw_maxq`, `rtx5090`, `rtx5080`, `rtx5070ti`.

## Модели (55 записей: 51 целевых + 4 draft DSpark)

| id | Модель | Total, B | Active, B | Слои | KV heads | head_dim | Max ctx | Лицензия | Draft | Источник geometry |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |
| llama-3.1-8b | Llama 3.1 8B Instruct | 8.03 | 8.03 | 32 | 8 | 128 | 131072 | Llama 3.1 Community License | нет | https://huggingface.co/meta-llama/Llama-3.1-8B-Instruct/blob/main/config.json |
| llama-3.3-70b | Llama 3.3 70B Instruct | 70.6 | 70.6 | 80 | 8 | 128 | 131072 | Llama 3.3 Community License | нет | https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct/blob/main/config.json |
| llama-3.2-3b | Llama 3.2 3B Instruct | 3.21 | 3.21 | 28 | 8 | 128 | 131072 | Llama 3.2 Community License | нет | https://huggingface.co/meta-llama/Llama-3.2-3B-Instruct/blob/main/config.json |
| llama-3.1-405b | Llama 3.1 405B Instruct | 405 | 405 | 126 | 8 | 128 | 131072 | Llama 3.1 Community License | нет | https://huggingface.co/meta-llama/Llama-3.1-405B-Instruct/blob/main/config.json |
| qwen3-8b | Qwen3 8B | 8.2 | 8.2 | 36 | 8 | 128 | 40960 | Apache-2.0 | нет | https://huggingface.co/Qwen/Qwen3-8B/blob/main/config.json |
| qwen3-14b | Qwen3 14B | 14.8 | 14.8 | 40 | 8 | 128 | 40960 | Apache-2.0 | нет | https://huggingface.co/Qwen/Qwen3-14B/blob/main/config.json |
| qwen3-32b | Qwen3 32B | 32.8 | 32.8 | 64 | 8 | 128 | 40960 | Apache-2.0 | нет | https://huggingface.co/Qwen/Qwen3-32B/blob/main/config.json |
| qwen2.5-coder-32b | Qwen2.5 Coder 32B Instruct | 32.8 | 32.8 | 64 | 8 | 128 | 32768 | Apache-2.0 | нет | https://huggingface.co/Qwen/Qwen2.5-Coder-32B-Instruct/blob/main/config.json |
| qwen2.5-72b | Qwen2.5 72B Instruct | 72.7 | 72.7 | 80 | 8 | 128 | 32768 | Qwen Research License | нет | https://huggingface.co/Qwen/Qwen2.5-72B-Instruct/blob/main/config.json |
| qwen3-30b-a3b | Qwen3 30B A3B | 30.5 | 3.3 | 48 | 4 | 128 | 40960 | Apache-2.0 | нет | https://huggingface.co/Qwen/Qwen3-30B-A3B/blob/main/config.json |
| qwen3-235b-a22b | Qwen3 235B A22B | 235 | 22 | 94 | 4 | 128 | 131072 | Apache-2.0 | нет | https://huggingface.co/Qwen/Qwen3-235B-A22B/blob/main/config.json |
| qwen3-next-80b-a3b | Qwen3-Next 80B A3B | 80 | 3 | 48 | 4 | 128 | 262144 | Apache-2.0 | нет | https://huggingface.co/Qwen/Qwen3-Next-80B-A3B-Instruct/blob/main/config.json |
| gemma-3-27b | Gemma 3 27B IT | 27.4 | 27.4 | 62 | 16 | 256 | 131072 | Gemma Terms of Use | нет | https://huggingface.co/google/gemma-3-27b-it/blob/main/config.json |
| gemma-3-12b | Gemma 3 12B IT | 12.2 | 12.2 | 48 | 8 | 256 | 131072 | Gemma Terms of Use | нет | https://huggingface.co/google/gemma-3-12b-it/blob/main/config.json |
| gemma-3-4b | Gemma 3 4B IT | 4.3 | 4.3 | 34 | 4 | 256 | 131072 | Gemma Terms of Use | нет | https://huggingface.co/google/gemma-3-4b-it/blob/main/config.json |
| gemma-2-9b | Gemma 2 9B IT | 9.2 | 9.2 | 42 | 8 | 256 | 8192 | Gemma Terms of Use | нет | https://huggingface.co/google/gemma-2-9b-it/blob/main/config.json |
| mistral-small-3.2-24b | Mistral Small 3.2 24B | 23.6 | 23.6 | 40 | 8 | 128 | 131072 | Apache-2.0 | нет | https://huggingface.co/mistralai/Mistral-Small-3.2-24B-Instruct-2506/blob/main/config.json |
| mistral-nemo-12b | Mistral NeMo 12B | 12.2 | 12.2 | 40 | 8 | 128 | 128000 | Apache-2.0 | нет | https://huggingface.co/mistralai/Mistral-Nemo-Instruct-2407/blob/main/config.json |
| phi-3-medium-14b | Phi-3 Medium 14B | 14 | 14 | 40 | 10 | 128 | 131072 | MIT | нет | https://huggingface.co/microsoft/Phi-3-medium-128k-instruct/blob/main/config.json |
| mixtral-8x7b | Mixtral 8x7B Instruct | 46.7 | 12.9 | 32 | 8 | 128 | 32768 | Apache-2.0 | нет | https://huggingface.co/mistralai/Mixtral-8x7B-Instruct-v0.1/blob/main/config.json |
| mixtral-8x22b | Mixtral 8x22B Instruct | 141 | 39 | 56 | 8 | 128 | 65536 | Apache-2.0 | нет | https://huggingface.co/mistralai/Mixtral-8x22B-Instruct-v0.1/blob/main/config.json |
| deepseek-v3 | DeepSeek V3 | 671 | 37 | 61 | 1 | 576 | 131072 | DeepSeek Model License | нет | https://huggingface.co/deepseek-ai/DeepSeek-V3/blob/main/config.json |
| deepseek-v4-flash | DeepSeek V4 Flash | 284 | 13 | 64 | 1 | 576 | 1048576 | DeepSeek Model License | нет | https://huggingface.co/deepseek-ai/DeepSeek-V4-Flash/blob/main/config.json |
| deepseek-v4-pro | DeepSeek V4 Pro | 1600 | 49 | 80 | 1 | 576 | 1048576 | DeepSeek Model License | нет | https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro/blob/main/config.json |
| llama-4-scout | Llama 4 Scout | 109 | 17 | 48 | 8 | 128 | 10485760 | Llama 4 Community License | нет | https://huggingface.co/meta-llama/Llama-4-Scout-17B-16E-Instruct/blob/main/config.json |
| llama-4-maverick | Llama 4 Maverick | 400 | 17 | 48 | 8 | 128 | 1048576 | Llama 4 Community License | нет | https://huggingface.co/meta-llama/Llama-4-Maverick-17B-128E-Instruct/blob/main/config.json |
| kimi-k2.6 | Kimi K2.6 | 1000 | 32 | 61 | 1 | 576 | 262144 | Modified MIT | нет | https://huggingface.co/moonshotai/Kimi-K2.6/blob/main/config.json |
| glm-4.5-air | GLM-4.5 Air | 106 | 12 | 46 | 8 | 128 | 131072 | MIT | нет | https://huggingface.co/zai-org/GLM-4.5-Air/blob/main/config.json |
| gpt-oss-120b | GPT-OSS 120B | 117 | 5.1 | 36 | 8 | 64 | 131072 | Apache-2.0 | нет | https://huggingface.co/openai/gpt-oss-120b/blob/main/config.json |
| gpt-oss-20b | GPT-OSS 20B | 21 | 3.6 | 24 | 8 | 64 | 131072 | Apache-2.0 | нет | https://huggingface.co/openai/gpt-oss-20b/blob/main/config.json |
| deepseek-r1-distill-qwen-32b | DeepSeek R1 Distill Qwen 32B | 32.8 | 32.8 | 64 | 8 | 128 | 131072 | MIT | нет | https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Qwen-32B/blob/main/config.json |
| yi-1.5-34b | Yi 1.5 34B | 34.4 | 34.4 | 60 | 8 | 128 | 32768 | Apache-2.0 | нет | https://huggingface.co/01-ai/Yi-1.5-34B-Chat/blob/main/config.json |
| mimo_v2_6_pro | MiMo-V2.6-Pro | 1020 | 42 | 70 | 8 | 192 | 1048576 | MIT | нет | https://huggingface.co/XiaomiMiMo/MiMo-V2.6-Pro-RL/blob/main/config.json |
| deepseek_v4_1_flash | DeepSeek V4.1 Flash | 552 | 16 | 40 | 1 | 512 | 1048576 | MIT | нет | https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/blob/main/config.json |
| kimi_k3 | Kimi K3 | 2800 | 104 | 93 | 96 | 128 | 1048576 | Kimi K3 | нет | https://huggingface.co/moonshotai/Kimi-K3/blob/main/config.json |
| qwen3_8_2_4t_a95b | Qwen3.8 2.4T-A95B | 2400 | 95 | 92 | 4 | 256 | 262144 | Qwen3.8-Max | нет | https://huggingface.co/Qwen/Qwen3.8-2.4T-A95B/blob/main/config.json |
| glm_5_3 | GLM-5.3 | 744 | 40 | 78 | 64 | 192 | 1048576 | GLM-5.3 | нет | https://huggingface.co/zai-org/GLM-5.3/blob/main/config.json |
| minimax_m3 | MiniMax M3 | 428 | 23 | 60 | 4 | 128 | 1048576 | MiniMax Community | нет | https://huggingface.co/MiniMaxAI/MiniMax-M3/blob/main/config.json |
| mistral_small_4_119b | Mistral Small 4 119B | 119 | 6.5 | 36 | 32 | 128 | 262144 | Apache-2.0 | нет | https://huggingface.co/mistralai/Mistral-Small-4-119B-2603/blob/main/config.json |
| qwen3_6_35b_a3b | Qwen3.6-35B-A3B | 35 | 3 | 40 | 2 | 256 | 262144 | Apache-2.0 | нет | https://huggingface.co/Qwen/Qwen3.6-35B-A3B/blob/main/config.json |
| qwen3_8_27b | Qwen3.8-27B | 27 | 27 | 64 | 4 | 256 | 262144 | Apache-2.0 | нет | https://huggingface.co/Qwen/Qwen3.8-27B/blob/main/config.json |
| gemma_4_31b | Gemma 4 31B | 31 | 31 | 60 | 16 | 256 | 262144 | Apache-2.0 | нет | https://huggingface.co/google/gemma-4-31B-it/blob/main/config.json |
| gemma_4_12b | Gemma 4 12B | 11.95 | 11.95 | 48 | 8 | 256 | 262144 | Apache-2.0 | нет | https://huggingface.co/google/gemma-4-12B-it/blob/main/config.json |
| ornith_1_5_122b | Ornith 1.5 122B | 122 | 122 | 48 | 2 | 256 | 262144 | MIT | нет | https://huggingface.co/ornith-ai/Ornith-1.5-122B/blob/main/config.json |
| dspark-draft-qwen3-8b | DSpark Draft for Qwen3-8B | 0.5 | 0.5 | 36 | 8 | 128 | 40960 | MIT | да | https://github.com/deepseek-ai/DSpark |
| dspark-draft-llama-3.1-8b | DSpark Draft for Llama 3.1 8B | 0.5 | 0.5 | 32 | 8 | 128 | 131072 | MIT | да | https://github.com/deepseek-ai/DSpark |
| dspark-draft-deepseek-v4-flash | DSpark Draft for DeepSeek V4-Flash | 1 | 1 | 43 | 1 | 512 | 1048576 | MIT | да | https://github.com/deepseek-ai/DSpark |
| dspark-draft-kimi-k3 | DSpark Draft for Kimi K3 | 1.5 | 1.5 | 93 | 96 | 128 | 1048576 | MIT | да | https://github.com/deepseek-ai/DSpark |
| qwen4_35b_a3b | Qwen4 35B A3B | 35 | 3 | 40 | 2 | 256 | 1048576 | Apache-2.0 | нет | https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/config.json |
| gemma_4_26b_a4b | Gemma 4 26B A4B | 26 | 4 | 30 | 8 | 256 | 262144 | Apache-2.0 | нет | https://huggingface.co/google/gemma-4-26B-A4B-it/blob/main/config.json |
| gigachat3_lightning | GigaChat 3 Lightning (10B-A1.8B) | 10 | 1.8 | 26 | 1 | 576 | 262144 | MIT | нет | https://huggingface.co/ai-sage/GigaChat3-10B-A1.8B-base/raw/main/config.json |
| gigachat3_1_ultra | GigaChat 3.1 Ultra (702B-A36B) | 702 | 36 | 64 | 1 | 576 | 262144 | MIT | нет | https://huggingface.co/ai-sage/GigaChat3.1-702B-A36B/raw/main/config.json |
| gigachat3_5_ultra | GigaChat 3.5 Ultra (432B-A28B) | 432 | 28 | 40 | 1 | 576 | 262144 | MIT | нет | https://huggingface.co/ai-sage/GigaChat3.5-432B-A28B-bf16/raw/main/config.json |
| gigachat4_708b_a41b | GigaChat 4 (708B-A41B) | 708 | 41 | 64 | 1 | 576 | 1048576 | MIT | нет | https://huggingface.co/ai-sage/GigaChat4-708B-A41B-bf16/raw/main/config.json |
| gigachat4_37b_a4b | GigaChat 4 37B-A4B | 37 | 4 | 32 | 1 | 576 | 1048576 | Noncommercial License 1.0 | нет | https://huggingface.co/ai-sage/GigaChat4-37B-A4B-bf16/raw/main/config.json |

Примечания:

- Для dense-моделей `params_active_b = params_total_b`.
- Для MoE активные параметры берутся из `config.json` и могут отличаться от маркетинговых округлений; для расчёта важна согласованность с каталогом.
- Для Gemma 2/3/4 используется `head_dim = 256`, для GPT-OSS — 64, для MLA-моделей — 576 (kv_lora_rank 512 + rope 64). Это не ошибка: `hidden_size / n_heads` дал бы другое значение.
- Llama 4 Scout заявлен с контекстом до 10M токенов; в каталоге указано 10 485 760. Для практического расчёта это означает очень большой KV-кеш и, как правило, `NO_FIT` без сжатия/кэширования.
- `deepseek-v4-flash`, `deepseek-v4-pro`, `kimi-k2.6` — записи на дату сбора; если репозиторий или `config.json` ещё не опубликован, использованы публичные анонсы и консервативные оценки. Проверяйте перед продакшеном.
- `max_context` — заявленное максимальное окно; реальная поддержка зависит от движка и версии модели.
- Гибридные архитектуры: у `qwen4_35b_a3b` (qwen4exp) в `config.json` задокументировано разделение 30 слоёв linear attention + 10 full-attention — в каталоге указано `kv_layers = 10` (линейные слои не несут KV). Гибридные GigaChat 3.5/4 (MLA + GatedDeltaNet/DSA) обрабатываются консервативно: послойный состав не документирован, KV-формула считает все слои как attention-слои.
- `qwen4_35b_a3b`: `expert_params_frac = 0.91` — оценка доли routed-экспертов (256 experts, top-8) по геометрии `config.json`; у остальных MoE-моделей поле не задано и используется дефолт 0.9 (см. ASSUMPTIONS §6).
- `MiMo-V2.6-Pro`: официальный репозиторий модели gated (HTTP 401), геометрия взята из `XiaomiMiMo/MiMo-V2.6-Pro-RL` (70 слоёв, 8 KV-heads, head_dim 192).
- `Ornith 1.5 122B`: в `config.json` обнаружены 256 экспертов (top-8), то есть архитектурно это MoE. По заданию запись внесена как dense (`moe = false`, 122/122); расхождение зафиксировано в `notes`.
- Семейства GigaChat 3/4 добавлены в версии 2026.12: геометрия сверена с `config.json` репозиториев `ai-sage` на Hugging Face. `gigachat4_37b_a4b` распространяется под лицензией «Noncommercial License 1.0» — `commercial_ok = false`.
- Дубли `deepseek_v4_flash`, `gpt_oss_120b`, `llama_4_maverick` удалены при ревизии: их роли выполняли `deepseek-v4-flash`, `gpt-oss-120b`, `llama-4-maverick`.
- `is_draft: true` помечает draft-модели DSpark. Они не участвуют в обычном подборе целевых моделей и используются только при включённом DSpark; `dspark_target_models` содержит id целевых моделей.

## Ссылки на первоисточники

Дата сбора: **2026-12-07**.

**NVIDIA**
- GeForce RTX 50 Series: <https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/>
- RTX PRO 5000 Blackwell: <https://www.nvidia.com/en-us/products/workstations/professional-desktop-gpus/rtx-pro-5000/>
- RTX PRO 6000 Blackwell: <https://www.nvidia.com/en-us/products/workstations/professional-desktop-gpus/rtx-pro-6000/>
- DGX Spark: <https://www.nvidia.com/en-us/products/workstations/dgx-spark/>
- B200/B300 Blackwell: <https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/>

**AMD**
- Radeon AI PRO R9700: <https://www.amd.com/en/products/graphics/workstations/radeon-pro/ai-pro-r9700.html>
- Instinct MI350X: <https://www.amd.com/en/products/accelerators/instinct/mi300/mi350x.html>
- ROCm documentation: <https://rocm.docs.amd.com/>

**Intel**
- Intel Arc Pro B70: <https://www.intel.com/content/www/us/en/products/sku/242861/intel-arc-pro-b70-graphics/specifications.html>
- oneAPI / XPU: <https://www.intel.com/content/www/us/en/developer/tools/oneapi/overview.html>

**Hugging Face (config.json)**
- <https://huggingface.co/XiaomiMiMo/MiMo-V2.6-Pro-RL>
- <https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash>
- <https://huggingface.co/moonshotai/Kimi-K3>
- <https://huggingface.co/Qwen/Qwen3.8-2.4T-A95B>
- <https://huggingface.co/zai-org/GLM-5.3>
- <https://huggingface.co/MiniMaxAI/MiniMax-M3>
- <https://huggingface.co/mistralai/Mistral-Small-4-119B-2603>
- <https://huggingface.co/openai/gpt-oss-120b>
- <https://huggingface.co/Qwen/Qwen3.6-35B-A3B>
- <https://huggingface.co/Qwen/Qwen3.8-27B>
- <https://huggingface.co/google/gemma-4-31B-it>
- <https://huggingface.co/google/gemma-4-12B-it>
- <https://huggingface.co/google/gemma-4-26B-A4B-it>
- <https://huggingface.co/ornith-ai/Ornith-1.5-122B>
- <https://huggingface.co/Qwen/Qwen4-35B-A3B>
- <https://huggingface.co/ai-sage/GigaChat3-10B-A1.8B-base>
- <https://huggingface.co/ai-sage/GigaChat3.1-702B-A36B>
- <https://huggingface.co/ai-sage/GigaChat3.5-432B-A28B-bf16>
- <https://huggingface.co/ai-sage/GigaChat4-708B-A41B-bf16>
- <https://huggingface.co/ai-sage/GigaChat4-37B-A4B-bf16>

## Квантизации (13 записей)

| id | Название | Семейство | Бит | Байт/параметр | KV байт/элемент | Комментарий |
| --- | --- | --- | ---: | ---: | ---: | --- |
| fp16 | FP16 | gpu | 16 | 2 | 2 | Полная точность, максимальная совместимость. |
| bf16 | BF16 | gpu | 16 | 2 | 2 | Полная точность с широким динамическим диапазоном. |
| fp8 | FP8 (E4M3) | gpu | 8 | 1 | 1 | Hopper/Ada/Blackwell; KV-кеш также можно держать в FP8. |
| int8 | INT8 | gpu | 8 | 1 | 1 | 8-битная весовая квантизация. |
| awq_4bit | AWQ 4-bit | gpu | 4 | 0.55 | 2 | Activation-aware weight quantization, хорошо для vLLM/SGLang. |
| gptq_4bit | GPTQ 4-bit | gpu | 4 | 0.55 | 2 | GPTQ, широкая поддержка в vLLM/TGI. |
| q8_0 | GGUF Q8_0 | gguf | 8 | 1.06 | 2 | Почти без потерь, удобно для llama.cpp. |
| q6_k | GGUF Q6_K | gguf | 6 | 0.82 | 2 | Компромисс качества и памяти. |
| q5_k_m | GGUF Q5_K_M | gguf | 5 | 0.7 | 2 | Средняя квантизация. |
| q4_k_m | GGUF Q4_K_M | gguf | 4 | 0.55 | 2 | Де-факто стандарт для локального инференса. |
| q3_k_m | GGUF Q3_K_M | gguf | 3 | 0.43 | 2 | Агрессивная квантизация, заметная потеря качества. |
| nvfp4 | NVFP4 | nvfp4 | 4 | 0.56 | 2 | 4-битный формат Blackwell (E2M1 + масштабы на блоки 16 + тензорный масштаб). Родной формат для движка Basalt; для MXFP4-паков размеры совпадают. |
| mxfp4 | MXFP4 | nvfp4 | 4 | 0.56 | 2 | OCP-стандарт MXFP4 (масштабы на блоки 32). Пакеты Basalt хранят experts-тензоры именно в MXFP4; эффективный размер ≈ NVFP4. |

Источники: документация llama.cpp (`quantize`, GGUF k-quants), карточки моделей GGUF на Hugging Face (например, `bartowski`, `TheBloke`), документация vLLM/AWQ/GPTQ, спецификация FP8 E4M3, спецификация NVFP4/MXFP4 (NVIDIA Blackwell + OCP MX форматы). Значения `bytes_per_param` — эффективные, проверены на типичных размерах файлов, а не только по формуле `bits / 8`.

## Движки (6 записей)

| id | Движок | GPU-only | Offload | TP | DSpark | Требуется архитектура | util_target | Overhead, ГБ | Семейство квантования |
| --- | --- | --- | --- | --- | --- | --- | ---: | ---: | --- |
| vllm | vLLM | да | нет | да | да | — | 0.9 | 1.5 | gpu |
| llama_cpp | llama.cpp | нет | да | нет | да | — | 0.95 | 1.5 | gguf |
| tgi | TGI | да | нет | да | нет | — | 0.9 | 1.5 | gpu |
| sglang | SGLang | да | нет | да | да | — | 0.9 | 1.5 | gpu |
| basalt | Basalt | нет | да | да | да | blackwell | 0.9 | 1.5 | nvfp4 |
| strata | Strata | нет | да | да | нет | — | 0.95 | 1.5 | gguf |

Источники: документация vLLM (`gpu_memory_utilization`, PagedAttention), llama.cpp (`n_gpu_layers`, layer-split), Hugging Face TGI, SGLang (RadixAttention), Basalt (jesdga95/basalt: docs/configuration, docs/running), Strata (Niko1221/Strata: README, AGENTS.md, docs/TERMINAL_LAUNCH.md). `overhead_gb = 1.5` — консервативная оценка, а не параметр движка по умолчанию.

### Basalt

Basalt — локальный движок для NVIDIA Blackwell (NVFP4/MXFP4-паки). Ключевые особенности из документации:

- Гибридное размещение: MoE-эксперты, не помещающиеся в VRAM, выгружаются в системную RAM (`resident-experts`).
- `gpu-mode`: `peer` / `split` / `tensor` / `pool` — до 4–8 карт.
- Встроенные спекулятивные драфтеры (DFlash/MTP/DSpark — зависят от модели); отключаются `spec 0`.
- `max-context` по умолчанию 8192 — задавать явно.
- Репозиторий: <https://github.com/jesdga95/basalt>.

### Strata

Strata — MoE-специализированный движок (GGUF-паки) с открытым API и кросс-вендорной поддержкой. Ключевые особенности из документации:

- Трёхуровневый offload **VRAM → RAM → NVMe** (lookup-таблица экспертов). В калькуляторе моделируются два уровня (VRAM → RAM); NVMe-уровень не учитывается — оценка консервативна.
- Железо: NVIDIA RTX 20–50 (CUDA), AMD RX 7000/9000 и AI PRO (HIP), Intel Arc (Linux, SYCL), Apple Silicon (Metal), Strix Halo, DGX Spark.
- Запуск: десктоп-приложение или терминал `strata launch` (`--model-path`, `--parallel`, `--gpu 0,1,…`, `--context 32k|64k|128k`, `--yes --no-tui`); сервер — OpenAI/Anthropic-совместимый API.
- MTP-спекулятивное декодирование встроено в паки (отдельная draft-модель не нужна) — поэтому `supports_dspark: false`.
- Оптимизирован под семейства Qwen3.8-Flash-Next, Qwen3.6-35B-A3B, Hy4-Flash, Inkling 2 Mini; для dense-моделей работает, но не оптимизирован. Скорость в калькуляторе считается общей формулой каталога; MoE-бонус движка не моделируется.
- Basalt — community-форк Strata, заточенный под RTX 50 (Blackwell).
- Репозиторий: <https://github.com/Niko1221/Strata>.

### DSpark

DSpark — спекулятивное декодирование DeepSeek с отдельной draft-моделью (EAGLE-style). В каталоге движков флаг `supports_dspark`: vLLM — да (PR #46995), llama.cpp — да (нативная поддержка с CUDA), TGI — нет, SGLang — да, Basalt — да (драфтеры встроены в пак), Strata — нет (собственное MTP-декодирование в паках).

- Репозиторий: <https://github.com/deepseek-ai/DSpark>
- Коэффициенты ускорения взяты из открытых обзоров и бенчмарков: KDnuggets (<https://www.kdnuggets.com/>) и блог Liquid AI (<https://www.liquid.ai/blog>).
- В расчёте используются консервативные значения: **1.5×** для vLLM/SGLang/Basalt и **1.3×** для llama.cpp. В открытых бенчмарках встречается до **1.85×** в зависимости от движка и размера батча.
- Draft-модели в `data/models.json` помечены `is_draft: true` и содержат `dspark_target_models` со списком целевых id. Их размеры (0.5–1.5B) — консервативная оценка, а не точные опубликованные параметры.
- Целевой id для Kimi K3 в каталоге — `kimi_k3` (именно он указан в `dspark_target_models` draft-модели), чтобы ссылка была согласована с записью каталога.

## CPU (12 записей)

| id | CPU | Ядра | Линии PCIe | TDP, Вт | Цена, USD | Примечание |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| ryzen-9-9950x | Ryzen 9 9950X | 16 | 24 | 170 | 620 |  |
| ryzen-9-7950x | Ryzen 9 7950X | 16 | 24 | 170 | 520 |  |
| core-i9-14900k | Core i9-14900K | 24 | 20 | 253 | 550 |  |
| core-ultra-9-285k | Core Ultra 9 285K | 24 | 24 | 250 | 590 |  |
| threadripper-7970x | Threadripper 7970X | 32 | 48 | 350 | 2500 |  |
| threadripper-7980x | Threadripper 7980X | 64 | 48 | 350 | 5000 |  |
| threadripper-pro-7995wx | Threadripper PRO 7995WX | 96 | 128 | 350 | 10000 |  |
| xeon-w9-3495x | Xeon w9-3495X | 56 | 112 | 350 | 6000 |  |
| xeon-silver-4410y | Xeon Silver 4410Y | 12 | 80 | 150 | 600 |  |
| xeon-gold-6430 | Xeon Gold 6430 | 32 | 80 | 270 | 2200 |  |
| epyc-9354 | EPYC 9354 | 32 | 128 | 280 | 3000 |  |
| epyc-9654 | EPYC 9654 | 96 | 128 | 360 | 9000 |  |

Примечания:

- Число линий PCIe — максимум для платформы; фактически доступное количество зависит от материнской платы, чипсета и занятых слотов.
- TDP — паспортный, а не измеренный. Для расчёта БП используется паспортный TDP с запасом 1.3.
- Цены — ориентировочные розничные на дату сбора.
- Для серверных платформ (Xeon, EPYC) цена материнской платы, RAM и шасси не входит.

## Ограничения источников

- Официальные страницы производителей иногда меняют URL и снимают спецификации старых карт. Значения зафиксированы на дату сбора.
- Пропускная способность памяти — паспортная. Реальная эффективная пропускная способность ниже на 10–25% в зависимости от доступа; это частично учтено коэффициентами скорости.
- Цены на GPU в рознице и контрактах могут отличаться в разы. Для датацентровых карт ориентируйтесь на контракт, а не на таблицу.
- `config.json` для некоторых моделей использует поля `num_key_value_heads`, `head_dim`, `max_position_embeddings`; в каталог перенесены уже нормализованные значения. Для MLA-моделей поля могут называться иначе, поэтому использованы эффективные значения.
- Если модель отсутствует в каталоге, это не значит, что она не запустится. Каталог покрывает популярные семейства и не претендует на полноту.
- Данные о будущих моделях (DeepSeek V4, Kimi K2.6, GigaChat 4) могут быть неполными или основанными на анонсах. Перед использованием проверяйте официальный `config.json`.

## Как обновлять

1. Возьмите новое значение из первоисточника.
2. Обновите `data/*.json`.
3. Если изменилась структура — обновите `schemas/*.json` и при необходимости `DATA_VERSION`.
4. Обновите эту таблицу и дату `collected_at`.
5. Запустите `npm run validate:data`, `npm test`, `npm run build`, `npm run smoke`.
6. Если изменились допущения или коэффициенты, обновите `ASSUMPTIONS.md` и версию формул `CALC_VERSION`.

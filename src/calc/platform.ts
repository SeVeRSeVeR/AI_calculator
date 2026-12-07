import type { Cpu, Gpu } from '../data/types';
import { ru, type Dict } from '../i18n/index';
import { offloadRamMinGb, psuWatts, roundUpTo, sum } from './core';

const RAM_MODULES = [8, 16, 32, 64, 128, 256, 512];
const PSU_MODULES = [650, 850, 1000, 1200, 1600, 2000];
const NVME_MODULES = [1024, 2048, 4096, 8192, 16384, 32768];

export interface PlatformInput {
  gpus: Gpu[];
  cpus: Cpu[];
  weightsGb: number;
  weightsOffloadedGb: number;
  kvOffloadedGb?: number;
  offloadRatio: number;
  unifiedMemory?: boolean;
  modelsExpected?: number;
  /** Указанная пользователем системная RAM (ГБ); при нехватке — предупреждение. */
  availableRamGb?: number;
}

export interface PlatformRecommendation {
  cpu: Cpu;
  cpuNote: string;
  requiredPcieLanes: number;
  coresMin: number;
  ramGb: number;
  ramNote: string;
  nvmeGb: number;
  nvmeNote: string;
  psuW: number;
  psuNote: string;
  cooling: string;
  coolingNote: string;
  warnings: string[];
  extraPriceUsd: number;
}

function pickCpu(cpus: Cpu[], requiredLanes: number, coresMin: number): { cpu: Cpu; exact: boolean } {
  const exact = cpus
    .filter((cpu) => cpu.pcie_lanes >= requiredLanes && cpu.cores >= coresMin)
    .sort((a, b) => a.price_usd - b.price_usd || a.tdp_w - b.tdp_w || b.cores - a.cores);
  if (exact.length > 0) return { cpu: exact[0], exact: true };
  const fallback = [...cpus].sort(
    (a, b) => b.pcie_lanes - a.pcie_lanes || b.cores - a.cores || a.price_usd - b.price_usd,
  );
  return { cpu: fallback[0], exact: false };
}

export function recommendPlatform(input: PlatformInput, dict: Dict = ru): PlatformRecommendation {
  const { gpus, cpus, weightsGb, weightsOffloadedGb, offloadRatio } = input;
  const gpuCount = gpus.length;
  const warnings: string[] = [];
  const totalGpuTdp = sum(gpus.map((gpu) => gpu.tdp_w));
  const datacenter = gpus.some((gpu) => gpu.class === 'datacenter');
  const unified = input.unifiedMemory ?? gpus.some((gpu) => gpu.unified_memory);

  // §4.12
  const requiredLanes = unified ? 0 : (datacenter ? 8 : 16) * gpuCount;
  const coresMin = Math.max(8, 2 * gpuCount) + (offloadRatio > 0 ? 4 : 0);
  const { cpu, exact } = pickCpu(cpus, requiredLanes, coresMin);
  if (!exact) {
    warnings.push(dict.calc.platform.noCpu(requiredLanes, coresMin));
  }

  const cpuNote = offloadRatio > 0
    ? dict.calc.platform.cpuNoteOffload
    : dict.calc.platform.cpuNoteFull;

  // §4.11
  const kvOffloaded = input.kvOffloadedGb ?? 0;
  const ramRaw = offloadRatio > 0 ? offloadRamMinGb(weightsOffloadedGb, kvOffloaded) : 16;
  const ramGb = roundUpTo(Math.max(16, ramRaw), RAM_MODULES);
  if (ramRaw > 512) warnings.push(dict.calc.platform.ramLarge);
  if (
    input.availableRamGb !== undefined &&
    input.availableRamGb > 0 &&
    ramGb > input.availableRamGb
  ) {
    warnings.push(dict.calc.platform.ramExceeds(input.availableRamGb, ramGb));
  }
  const ramNote = offloadRatio > 0
    ? dict.calc.platform.ramNoteOffload(weightsOffloadedGb.toFixed(1))
    : dict.calc.platform.ramNoteFull(ramGb);
  if (unified) warnings.push(dict.calc.platform.unifiedWarning);

  // §4.14
  const modelsExpected = input.modelsExpected ?? 5;
  const nvmeRaw = Math.max(1024, weightsGb * modelsExpected * 1.2);
  const nvmeGb = roundUpTo(nvmeRaw, NVME_MODULES);
  if (nvmeRaw > 32768) warnings.push(dict.calc.platform.nvmeLarge);
  const nvmeNote = dict.calc.platform.nvmeNote(weightsGb.toFixed(1), modelsExpected);

  // §4.13
  const psuRaw = psuWatts(totalGpuTdp, cpu.tdp_w);
  const psuW = roundUpTo(psuRaw, PSU_MODULES);
  if (psuRaw > 2000) warnings.push(dict.calc.platform.psuLarge);
  const psuNote = dict.calc.platform.psuNote(totalGpuTdp.toFixed(0), cpu.tdp_w.toFixed(0));

  // Охлаждение
  const cooling = totalGpuTdp >= 1200
    ? dict.calc.platform.coolingHigh
    : totalGpuTdp >= 600
      ? dict.calc.platform.coolingMid
      : dict.calc.platform.coolingLow;
  const coolingNote = datacenter
    ? dict.calc.platform.coolingNoteDatacenter
    : dict.calc.platform.coolingNoteNormal(totalGpuTdp.toFixed(0));

  const extraPriceUsd = cpu.price_usd;

  return {
    cpu,
    cpuNote,
    requiredPcieLanes: requiredLanes,
    coresMin,
    ramGb,
    ramNote,
    nvmeGb,
    nvmeNote,
    psuW,
    psuNote,
    cooling,
    coolingNote,
    warnings,
    extraPriceUsd,
  };
}

/**
 * Чистые предикаты фильтров каталога моделей (раздел помощи «Каталог моделей»).
 * VRAM — по весам в Q4_K_M; скорость — прокси по активным параметрам:
 * decode-темп обратно пропорционален байтам на токен, поэтому MoE с малым
 * active летает даже при больших общих параметрах.
 */

export type VramRange = 'all' | 's' | 'm' | 'l' | 'xl';
export type SpeedRange = 'all' | 'fast' | 'mid' | 'slow';

export const VRAM_ORDER: VramRange[] = ['all', 's', 'm', 'l', 'xl'];
export const SPEED_ORDER: SpeedRange[] = ['all', 'fast', 'mid', 'slow'];

/** Границы диапазонов VRAM в ГБ: [0,8), [8,16), [16,32), [32,∞). */
export function inVramRange(weightsGb: number | null, range: VramRange): boolean {
  if (range === 'all') return true;
  if (weightsGb === null) return false;
  switch (range) {
    case 's':
      return weightsGb < 8;
    case 'm':
      return weightsGb >= 8 && weightsGb < 16;
    case 'l':
      return weightsGb >= 16 && weightsGb < 32;
    case 'xl':
      return weightsGb >= 32;
  }
}

/** Границы диапазонов активных параметров (млрд): ≤8, (8,32], >32. */
export function inSpeedRange(activeB: number, range: SpeedRange): boolean {
  if (range === 'all') return true;
  switch (range) {
    case 'fast':
      return activeB <= 8;
    case 'mid':
      return activeB > 8 && activeB <= 32;
    case 'slow':
      return activeB > 32;
  }
}
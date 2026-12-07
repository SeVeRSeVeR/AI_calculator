import { useI18n } from '../i18n/useI18n';
import { gb } from './format';

export interface VramSegment {
  label: string;
  gb: number;
  className: string;
}

export interface VramPerGpu {
  usedGb: number;
  budgetGb: number;
  count: number;
  gpuName?: string;
}

/**
 * Полоса распределения VRAM с легендой и (опционально) разбивкой по картам.
 * Ширина сегментов считается от бюджета totalGb; переполнение подсвечивается отдельно.
 */
export function VramBar({
  segments,
  totalGb,
  perGpu = null,
  extraLegend = [],
}: {
  segments: VramSegment[];
  totalGb: number;
  perGpu?: VramPerGpu | null;
  extraLegend?: VramSegment[];
}) {
  const { locale, t } = useI18n();
  const total = Math.max(0.001, totalGb);
  const segmentsSumGb = segments.reduce((acc, segment) => acc + segment.gb, 0);
  const overflow = segmentsSumGb > total;
  const freeGb = Math.max(0, total - segmentsSumGb);

  let cursor = 0;
  const rendered = segments.map((segment) => {
    const pct = Math.min(100 - cursor, Math.max(0, (segment.gb / total) * 100));
    cursor += pct;
    return { ...segment, pct };
  });

  const ariaLabel = t.vramBar.aria(
    [
      ...segments.map((segment) => `${segment.label} ${gb(segment.gb, locale)}`),
      overflow
        ? t.vramBar.overflow(gb(segmentsSumGb - total, locale))
        : t.vramBar.free(gb(freeGb, locale)),
      ...extraLegend.map((segment) => `${segment.label} ${gb(segment.gb, locale)}`),
    ].join('; '),
  );

  return (
    <div className="vram-bar-block">
      <div
        className="vram-bar"
        role="img"
        aria-label={ariaLabel}
      >
        {rendered.map((segment) => (
          <span
            key={segment.label}
            className={segment.className}
            style={{ width: `${segment.pct}%` }}
            title={t.vramBar.segmentTitle(segment.label, gb(segment.gb, locale))}
          />
        ))}
        {overflow ? (
          <span
            className="bar-overflow"
            style={{ width: '100%' }}
            title={t.vramBar.overflowTitle(gb(segmentsSumGb - total, locale))}
          />
        ) : (
          <span className="bar-free" style={{ width: `${Math.max(0, 100 - cursor)}%` }} />
        )}
      </div>

      <ul className="vram-legend" aria-hidden="true">
        {segments.map((segment) => (
          <li key={segment.label}>
            <span className={`legend-swatch ${segment.className}`} />
            {segment.label}: {gb(segment.gb, locale)}
          </li>
        ))}
        {overflow ? (
          <li>
            <span className="legend-swatch bar-overflow" />
            {t.vramBar.overflowLegend(gb(segmentsSumGb - total, locale))}
          </li>
        ) : (
          <li>
            <span className="legend-swatch legend-swatch--free" />
            {t.vramBar.freeLegend(gb(freeGb, locale))}
          </li>
        )}
        {extraLegend.map((segment) => (
          <li key={segment.label}>
            <span className={`legend-swatch ${segment.className}`} />
            {segment.label}: {gb(segment.gb, locale)}
          </li>
        ))}
      </ul>

      {perGpu && perGpu.count > 1 ? (
        <div className="vram-pergpu">
          <div className="vram-pergpu-bars" aria-hidden="true">
            {Array.from({ length: perGpu.count }, (_, index) => (
              <span
                key={index}
                className="vram-pergpu-bar"
                title={t.vramBar.cardTitle(
                  index + 1,
                  gb(perGpu.usedGb, locale),
                  gb(perGpu.budgetGb, locale),
                )}
              >
                <span
                  className={perGpu.usedGb > perGpu.budgetGb ? 'bar-overflow' : 'bar-pergpu'}
                  style={{ width: `${Math.min(100, (perGpu.usedGb / Math.max(0.001, perGpu.budgetGb)) * 100)}%` }}
                />
              </span>
            ))}
          </div>
          <p className="vram-pergpu-note muted">
            {t.vramBar.perGpuNote(
              perGpu.count,
              perGpu.gpuName ?? 'GPU',
              gb(perGpu.usedGb, locale),
              gb(perGpu.budgetGb, locale),
            )}
          </p>
        </div>
      ) : null}
    </div>
  );
}
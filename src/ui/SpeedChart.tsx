import { useI18n } from '../i18n/useI18n';
import type { ModelEvaluation } from '../calc/fit';
import type { FitStatus } from '../data/types';
import { tps } from './format';

/* var() в SVG presentation-атрибутах поддержан не во всех браузерах — цвета передаём через style. */
const STATUS_COLOR: Record<FitStatus, string> = {
  FITS_FULL: 'var(--ok)',
  FITS_TIGHT: 'var(--tight)',
  FITS_WITH_RAM: 'var(--ram)',
  NO_FIT: 'var(--bad)',
};

const WIDTH = 1000;
const LABEL_W = 250;
const VALUE_W = 96;
const ROW_H = 26;
const TOP_H = 22;

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

/**
 * Горизонтальный график tok/s на пользователя по всем подходящим моделям.
 * Чистый SVG: столбцы, линия цели, подписи значений. Без внешних библиотек.
 */
export function SpeedChart({
  evaluations,
  targetToks,
}: {
  evaluations: ModelEvaluation[];
  targetToks: number;
}) {
  const { locale, t } = useI18n();
  const rows = [...evaluations].sort((a, b) => b.speed.tokPerSeq - a.speed.tokPerSeq);
  const chartW = WIDTH - LABEL_W - VALUE_W;
  const maxValue = Math.max(targetToks * 1.1, ...rows.map((row) => row.speed.tokPerSeq), 1);
  const height = TOP_H + rows.length * ROW_H + 6;
  const xOf = (value: number): number => LABEL_W + (value / maxValue) * chartW;
  const targetX = xOf(targetToks);

  const aboveTarget = rows.filter((row) => row.speed.tokPerSeq >= targetToks).length;
  const summary = t.chart.summary(
    rows.length,
    aboveTarget,
    targetToks,
    tps(rows[0]?.speed.tokPerSeq ?? 0, locale),
  );

  if (rows.length === 0) return null;

  return (
    <figure className="speed-chart" role="img" aria-label={summary}>
      <figcaption className="speed-chart-caption muted">
        {t.chart.caption}
      </figcaption>
      <div className="speed-chart-scroll">
        <svg viewBox={`0 0 ${WIDTH} ${height}`} preserveAspectRatio="xMinYMin meet">
          <line
            x1={targetX}
            y1={4}
            x2={targetX}
            y2={height - 4}
            style={{ stroke: 'var(--accent-2)' }}
            strokeWidth={1.5}
            strokeDasharray="5 4"
          />
          <text x={Math.min(targetX + 6, WIDTH - 130)} y={13} className="speed-chart-target-label">
            {t.chart.target(targetToks)}
          </text>
          {rows.map((row, index) => {
            const y = TOP_H + index * ROW_H;
            const barW = Math.max(1, xOf(row.speed.tokPerSeq) - LABEL_W);
            const name = truncate(row.model.name, 36);
            return (
              <g key={row.model.id}>
                <title>
                  {t.chart.rowTitle(
                    row.model.name,
                    tps(row.speed.tokPerSeq, locale),
                    t.statusShort[row.status],
                    tps(row.speed.totalTokS, locale),
                  )}
                </title>
                <text x={0} y={y + ROW_H / 2 + 4} className="speed-chart-label">
                  {name}
                </text>
                <rect
                  x={LABEL_W}
                  y={y + 5}
                  width={barW}
                  height={ROW_H - 10}
                  rx={4}
                  style={{ fill: STATUS_COLOR[row.status] }}
                  opacity={0.85}
                />
                <text x={LABEL_W + barW + 8} y={y + ROW_H / 2 + 4} className="speed-chart-value">
                  {tps(row.speed.tokPerSeq, locale)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </figure>
  );
}
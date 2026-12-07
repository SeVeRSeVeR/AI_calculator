import { useI18n } from '../i18n/useI18n';
import type { HardwareConfig } from '../calc/configs';
import { gb, money, num, pct, tps } from './format';
import { PlatformPanel } from './PlatformPanel';
import { VramBar } from './VramBar';

export function ConfigCard({
  config,
  collapsed,
  onLaunch,
}: {
  config: HardwareConfig;
  collapsed?: boolean;
  /** Открыть диалог «Конфигурация запуска»; если не задан — кнопка не рендерится. */
  onLaunch?: (config: HardwareConfig) => void;
}) {
  const { locale, t } = useI18n();
  const reserved = Math.max(0, config.vramUsedGb - config.weightsInVramGb - config.kvGb);

  const segments = [
    { label: t.labels.weights, gb: config.weightsInVramGb, className: 'bar-weights' },
    { label: t.labels.kv, gb: config.kvGb, className: 'bar-kv' },
    { label: t.labels.overhead, gb: reserved, className: 'bar-reserved' },
  ];
  const extraLegend =
    config.weightsOffloadedGb > 0
      ? [{ label: t.labels.offload, gb: config.weightsOffloadedGb, className: 'legend-swatch--ram' }]
      : [];

  return (
    <article className={`config-card config-card--${config.kind.toLowerCase()}`}>
      <header className="config-head">
        <div>
          <span className="eyebrow">{config.kind}</span>
          <h3>{collapsed ? t.configCard.collapsedTitle : t.configCard.titles[config.kind]}</h3>
          <p>{collapsed ? t.configCard.collapsedSubtitle : t.configCard.subtitles[config.kind]}</p>
        </div>
        <div className="config-price">{money(config.priceUsd, locale)}</div>
      </header>

      <div className="config-gpu">
        <strong>{config.gpuCount} × {config.gpu.name}</strong>
        <span>
          {gb(config.physicalVramGb, locale)} {t.configCard.physically} · {gb(config.allocatedVramGb, locale)}{' '}
          {t.configCard.available} · {gb(config.vramUsedGb, locale)} {t.configCard.used} ·{' '}
          {config.gpu.class === 'datacenter' ? 'datacenter' : config.gpu.class === 'prosumer' ? 'prosumer' : 'consumer'} ·{' '}
          {config.interconnect}
        </span>
      </div>

      <VramBar
        segments={segments}
        totalGb={config.allocatedVramGb}
        extraLegend={extraLegend}
        perGpu={{
          usedGb: config.vramUsedGb / config.gpuCount,
          budgetGb: config.allocatedVramGb / config.gpuCount,
          count: config.gpuCount,
          gpuName: config.gpu.name,
        }}
      />

      <dl className="metrics">
        <div>
          <dt>{t.modelCard.weightsInVram}</dt>
          <dd>{gb(config.weightsInVramGb, locale)}</dd>
        </div>
        <div>
          <dt>{t.labels.kv}</dt>
          <dd>{gb(config.kvGb, locale)}</dd>
        </div>
        <div>
          <dt>{t.labels.offload}</dt>
          <dd>{config.weightsOffloadedGb > 0 ? `${gb(config.weightsOffloadedGb, locale)} (${pct(config.offloadRatio, locale)})` : '—'}</dd>
        </div>
        <div>
          <dt>{t.configCard.spareVram}</dt>
          <dd>{pct(Math.max(0, config.spareRatio), locale)}</dd>
        </div>
        <div>
          <dt>{t.labels.maxParallel}</dt>
          <dd>{config.maxParallel}</dd>
        </div>
        <div>
          <dt>{t.modelCard.speedPerSeq}</dt>
          <dd>{tps(config.speed.tokPerSeqMin, locale)}–{tps(config.speed.tokPerSeqMax, locale)} tok/s</dd>
        </div>
        <div>
          <dt>{t.modelCard.total}</dt>
          <dd>{tps(config.speed.totalTokS, locale)} tok/s</dd>
        </div>
        <div>
          <dt>{t.configCard.batchEfficiency}</dt>
          <dd>{num(config.speed.batchEfficiency * 100, 0, locale)}%</dd>
        </div>
      </dl>

      {config.dsparkRequested ? (
        config.dsparkSpeedup > 1 ? (
          <p className="model-dspark">
            {t.dspark.applied(num((config.dsparkSpeedup - 1) * 100, 0, locale), gb(config.draftWeightsGb, locale))}
          </p>
        ) : (
          <p className="model-warning">{config.dsparkWarning ?? t.dspark.notApplied}</p>
        )
      ) : null}

      {config.offloadRatio > 0 ? (
        <p className="model-warning">
          {t.offload.configWarning(
            pct(config.offloadRatio, locale),
            num(1 / Math.max(config.speed.offloadPenalty, 0.01), 1, locale),
          )}
        </p>
      ) : null}

      <PlatformPanel platform={config.platform} compact />

      {config.warnings.length > 0 ? (
        <ul className="warnings" aria-label={t.configCard.warningsAria}>
          {config.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      ) : null}

      {t.configCard.priceNote ? (
        <p className="muted config-price-note">{t.configCard.priceNote}</p>
      ) : null}

      {onLaunch ? (
        <div className="card-actions">
          <button type="button" className="button button--ghost" onClick={() => onLaunch(config)}>
            {t.launch.button}
          </button>
        </div>
      ) : null}
    </article>
  );
}
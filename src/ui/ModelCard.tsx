import { useI18n } from '../i18n/useI18n';
import type { ModelEvaluation } from '../calc/fit';
import type { FitReason, FitStatus } from '../data/types';
import { gb, num, pct, tokens, tps } from './format';
import { VramBar } from './VramBar';

const STATUS_CLASS: Record<FitStatus, string> = {
  FITS_FULL: 'ok',
  FITS_TIGHT: 'tight',
  FITS_WITH_RAM: 'ram',
  NO_FIT: 'bad',
};

export function ModelCard({
  evaluation,
  selected,
  onSelect,
  onLaunch,
  sideLabel,
  gpuName,
}: {
  evaluation: ModelEvaluation;
  selected: boolean;
  onSelect: (id: string) => void;
  /** Открыть диалог «Конфигурация запуска»; если не задан — кнопка не рендерится. */
  onLaunch?: (evaluation: ModelEvaluation) => void;
  sideLabel?: string;
  gpuName?: string;
}) {
  const { locale, t } = useI18n();
  const { model, quant, full } = evaluation;
  const reserved = full.overheadGb + full.workspaceGb;
  const vramPercent = full.vramPhysicalGb > 0 ? evaluation.vramUsedGb / full.vramPhysicalGb : 0;
  const reason =
    evaluation.reason !== 'OK'
      ? t.reasons[evaluation.reason as Exclude<FitReason, 'OK'>] ?? null
      : null;

  const segments = [
    { label: t.labels.weights, gb: evaluation.weightsInVramGb, className: 'bar-weights' },
    { label: t.labels.kv, gb: evaluation.kvGb, className: 'bar-kv' },
    { label: t.labels.overhead, gb: reserved, className: 'bar-reserved' },
  ];
  const extraLegend =
    evaluation.weightsOffloadedGb > 0
      ? [{ label: t.labels.offload, gb: evaluation.weightsOffloadedGb, className: 'legend-swatch--ram' }]
      : [];

  return (
    <article className={`model-card status-${STATUS_CLASS[evaluation.status]}${selected ? ' selected' : ''}`}>
      <header className="model-card-head">
        <div>
          <h3>{model.name}</h3>
          <p>
            {model.vendor} · {num(model.params_total_b, 1, locale)}B
            {model.moe ? ` MoE / ${num(model.params_active_b, 1, locale)}B active` : ` ${t.modelCard.dense}`} · {quant.name}
          </p>
        </div>
        <span className={`badge badge--${STATUS_CLASS[evaluation.status]}`}>{t.statusLabel[evaluation.status]}</span>
      </header>

      <VramBar
        segments={segments}
        totalGb={full.vramTotalGb}
        extraLegend={extraLegend}
        perGpu={{
          usedGb: evaluation.perGpuFootprintGb,
          budgetGb: full.vramPerGpuGb,
          count: full.gpuCount,
          gpuName,
        }}
      />

      <dl className="metrics">
        <div>
          <dt>{t.labels.weights}</dt>
          <dd>{gb(evaluation.weightsInVramGb, locale)}</dd>
        </div>
        <div>
          <dt>{t.modelCard.kvAt(tokens(full.contextTokens))}</dt>
          <dd>{gb(evaluation.kvGb, locale)}</dd>
        </div>
        <div>
          <dt>{t.modelCard.totalVram}</dt>
          <dd>{gb(evaluation.vramUsedGb, locale)} <small>{t.modelCard.fromCards(pct(vramPercent, locale))}</small></dd>
        </div>
        <div>
          <dt>{t.labels.maxParallel}</dt>
          <dd>{evaluation.maxParallel}</dd>
        </div>
        <div>
          <dt>{t.modelCard.speedPerSeq}</dt>
          <dd>{tps(evaluation.speed.tokPerSeqMin, locale)}–{tps(evaluation.speed.tokPerSeqMax, locale)} tok/s</dd>
        </div>
        <div>
          <dt>{t.modelCard.total}</dt>
          <dd>{tps(evaluation.speed.totalTokS, locale)} tok/s</dd>
        </div>
      </dl>

      <p className="model-meta-line">
        {t.modelCard.layers(model.n_layers)} · {model.n_kv_heads} KV-heads · head_dim {model.head_dim} ·{' '}
        {t.modelCard.contextUpTo(tokens(model.max_context))} · {model.license}{' '}
        {model.commercial_ok ? `(${t.modelCard.licenseOk})` : `(${t.modelCard.licenseLimited})`}
      </p>

      {evaluation.dsparkRequested ? (
        evaluation.dsparkSpeedup > 1 ? (
          <p className="model-dspark">
            {t.dspark.applied(num((evaluation.dsparkSpeedup - 1) * 100, 0, locale), gb(evaluation.draftWeightsGb, locale))}
          </p>
        ) : (
          <p className="model-warning">{evaluation.dsparkWarning ?? t.dspark.notApplied}</p>
        )
      ) : null}

      {evaluation.weightsOffloadedGb > 0 ? (
        <p className="model-warning">
          {t.offload.modelWarning(
            pct(evaluation.offloadRatio, locale),
            gb(evaluation.weightsOffloadedGb, locale),
            num(1 / Math.max(evaluation.speed.offloadPenalty, 0.01), 1, locale),
          )}
        </p>
      ) : null}
      {evaluation.status === 'FITS_TIGHT' ? (
        <p className="model-warning">
          {t.tight.warning(pct(Math.max(0, evaluation.spareRatio), locale))}
        </p>
      ) : null}
      {!evaluation.servesRequestedUsers && evaluation.status !== 'NO_FIT' ? (
        <p className="model-warning">
          {t.kvPool.warning(evaluation.maxParallel, full.users)}
        </p>
      ) : null}
      {evaluation.status === 'NO_FIT' && reason ? <p className="model-warning">{reason}</p> : null}

      <div className="card-actions">
        {evaluation.status === 'NO_FIT' ? (
          <span className="muted">{sideLabel ?? t.modelCard.sideLabel}</span>
        ) : (
          <>
            {onLaunch ? (
              <button
                type="button"
                className="button button--ghost"
                onClick={() => onLaunch(evaluation)}
              >
                {t.launch.button}
              </button>
            ) : null}
            <button
              type="button"
              className="button button--ghost"
              aria-pressed={selected}
              onClick={() => onSelect(model.id)}
            >
              {selected ? t.modelCard.platformShown : t.modelCard.platformPick}
            </button>
          </>
        )}
      </div>
    </article>
  );
}
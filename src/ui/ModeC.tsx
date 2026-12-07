import { useMemo } from 'react';
import { buildComparison, type CompareRow } from '../calc/compare';
import { defaultQuantForEngine, quantizationsForEngine } from '../data/loader';
import { MAX_COMPARE_CONFIGS, PROFILES, type CompareConfigForm } from '../state/forms';
import { useAppStore } from '../state/store';
import { useI18n } from '../i18n/useI18n';
import { gb, money, num, tps } from './format';
import { ValidatedInput } from './ValidatedInput';

/**
 * Режим C — сравнение аппаратных конфигураций.
 * Общая нагрузка (контекст, пользователи, профиль) + до трёх конфигураций
 * «GPU × количество + движок + модель + квантизация»; таблица сравнения
 * строится чистой функцией buildComparison.
 */
export function ModeC() {
  const catalog = useAppStore((state) => state.catalog);
  const c = useAppStore((state) => state.c);
  const setC = useAppStore((state) => state.setC);
  const { locale, t } = useI18n();

  const rows = useMemo(() => (catalog ? buildComparison(catalog, c, t) : []), [catalog, c, t]);

  if (!catalog) return null;

  const setConfig = (index: number, patch: Partial<CompareConfigForm>) => {
    setC({ configs: c.configs.map((config, i) => (i === index ? { ...config, ...patch } : config)) });
  };

  /** Смена движка: квантизация подтягивается под семейство движка. */
  const onEngineChange = (index: number, engineId: string) => {
    const quant = defaultQuantForEngine(catalog, engineId);
    setConfig(index, { engineId, quantId: quant.id });
  };

  const addConfig = () => {
    if (c.configs.length >= MAX_COMPARE_CONFIGS) return;
    const base = c.configs[0];
    const next: CompareConfigForm = base
      ? { ...base }
      : { gpuId: '', gpuCount: 1, engineId: 'vllm', modelId: '', quantId: 'awq_4bit' };
    setC({ configs: [...c.configs, next] });
  };

  const removeConfig = (index: number) => {
    if (c.configs.length <= 1) return;
    setC({ configs: c.configs.filter((_, i) => i !== index) });
  };

  const gpuOptionLabel = (item: (typeof catalog.gpus)[number]) =>
    `${item.name} — ${num(item.vram_gb, 0, locale)} ${t.units.gb} · ${num(item.bandwidth_gbs, 0, locale)} ${t.units.gbS} · ${num(item.tdp_w, 0, locale)} ${t.units.w}`;

  const gpusByClass = (className: (typeof catalog.gpus)[number]['class']) =>
    catalog.gpus
      .filter((item) => item.class === className)
      .sort(
        (a, b) =>
          (a.sort_rank ?? Number.MAX_SAFE_INTEGER) - (b.sort_rank ?? Number.MAX_SAFE_INTEGER) ||
          b.bandwidth_gbs - a.bandwidth_gbs,
      );

  // Лучшая скорость (max tok/s на пользователя) и минимальная цена — для подсветки.
  const validRows = rows.filter((row) => !row.invalid && row.evaluation);
  const bestSpeed = validRows.length
    ? Math.max(...validRows.map((row) => row.evaluation!.speed.tokPerSeq))
    : null;
  const priced = validRows.filter((row) => row.priceUsd !== null);
  const bestPrice = priced.length ? Math.min(...priced.map((row) => row.priceUsd!)) : null;

  const renderGpuSelect = (config: CompareConfigForm, index: number) => (
    <div className="field">
      <label htmlFor={`compare-gpu-${index}`}>{t.labels.gpu}</label>
      <select
        id={`compare-gpu-${index}`}
        value={config.gpuId}
        onChange={(event) => setConfig(index, { gpuId: event.target.value })}
      >
        <option value="">{t.placeholders.gpu}</option>
        <optgroup label={t.optgroups.consumer}>
          {gpusByClass('consumer').map((item) => (
            <option key={item.id} value={item.id}>{gpuOptionLabel(item)}</option>
          ))}
        </optgroup>
        <optgroup label={t.optgroups.workstation}>
          {gpusByClass('prosumer').map((item) => (
            <option key={item.id} value={item.id}>{gpuOptionLabel(item)}</option>
          ))}
        </optgroup>
        <optgroup label={t.optgroups.datacenter}>
          {gpusByClass('datacenter').map((item) => (
            <option key={item.id} value={item.id}>{gpuOptionLabel(item)}</option>
          ))}
        </optgroup>
      </select>
    </div>
  );

  const renderConfigForm = (config: CompareConfigForm, index: number) => {
    const quants = quantizationsForEngine(catalog, config.engineId);
    return (
      <fieldset className="compare-config" key={index}>
        <legend className="compare-config-head">
          <span>{t.compare.configLabel(index + 1)}</span>
          <button
            type="button"
            className="button button--ghost compare-config-remove"
            aria-label={t.compare.removeAria(index + 1)}
            disabled={c.configs.length <= 1}
            onClick={() => removeConfig(index)}
          >
            {t.compare.remove}
          </button>
        </legend>
        <div className="field-row">
          {renderGpuSelect(config, index)}
          <ValidatedInput
            id={`compare-gpu-count-${index}`}
            label={t.labels.gpuCount}
            value={config.gpuCount}
            min={1}
            max={8}
            onChange={(value) => setConfig(index, { gpuCount: value })}
          />
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor={`compare-engine-${index}`}>{t.labels.engine}</label>
            <select
              id={`compare-engine-${index}`}
              value={config.engineId}
              onChange={(event) => onEngineChange(index, event.target.value)}
            >
              {catalog.engines.map((engine) => (
                <option key={engine.id} value={engine.id}>{engine.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`compare-quant-${index}`}>{t.labels.quant}</label>
            <select
              id={`compare-quant-${index}`}
              value={config.quantId}
              onChange={(event) => setConfig(index, { quantId: event.target.value })}
            >
              {quants.map((quant) => (
                <option key={quant.id} value={quant.id}>{quant.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor={`compare-model-${index}`}>{t.labels.model}</label>
          <select
            id={`compare-model-${index}`}
            value={config.modelId}
            onChange={(event) => setConfig(index, { modelId: event.target.value })}
          >
            <option value="">{t.placeholders.model}</option>
            <optgroup label={t.optgroups.dense}>
              {catalog.models
                .filter((item) => !item.is_draft && !item.moe)
                .map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
            </optgroup>
            <optgroup label={t.optgroups.moe}>
              {catalog.models
                .filter((item) => !item.is_draft && item.moe)
                .map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
            </optgroup>
          </select>
        </div>
      </fieldset>
    );
  };

  const metricCell = (row: CompareRow, metric: string): React.ReactNode => {
    if (row.invalid || !row.evaluation || !row.platform) {
      return <span className="muted">—</span>;
    }
    const evaluation = row.evaluation;
    const platform = row.platform;
    switch (metric) {
      case 'gpu':
        return `${row.gpuName} ×${row.gpuCount}`;
      case 'engine':
        return row.engineName;
      case 'model':
        return `${row.modelName} · ${row.quantName}`;
      case 'status':
        return t.statusLabel[evaluation.status];
      case 'totalVram':
        return gb(evaluation.totalMemoryGb, locale);
      case 'weights':
        return gb(evaluation.full.weightsGb, locale);
      case 'speedPerUser':
        return (
          <span className={bestSpeed !== null && evaluation.speed.tokPerSeq === bestSpeed ? 'compare-best' : undefined}>
            {tps(evaluation.speed.tokPerSeq, locale)}
          </span>
        );
      case 'speedTotal':
        return tps(evaluation.speed.totalTokS, locale);
      case 'maxParallel':
        return String(evaluation.maxParallel);
      case 'ram':
        return gb(platform.ramGb, locale);
      case 'psu':
        return `${num(platform.psuW, 0, locale)} ${t.units.w}`;
      case 'cpu':
        return platform.cpu.name;
      case 'price':
        return (
          <span className={bestPrice !== null && row.priceUsd === bestPrice ? 'compare-best' : undefined}>
            {money(row.priceUsd, locale)}
          </span>
        );
      default:
        return '—';
    }
  };

  const metrics: Array<{ key: string; label: string }> = [
    { key: 'gpu', label: t.compare.rows.gpu },
    { key: 'engine', label: t.compare.rows.engine },
    { key: 'model', label: t.compare.rows.model },
    { key: 'status', label: t.compare.rows.status },
    { key: 'totalVram', label: t.compare.rows.totalVram },
    { key: 'weights', label: t.compare.rows.weights },
    { key: 'speedPerUser', label: t.compare.rows.speedPerUser },
    { key: 'speedTotal', label: t.compare.rows.speedTotal },
    { key: 'maxParallel', label: t.compare.rows.maxParallel },
    { key: 'ram', label: t.compare.rows.ram },
    { key: 'psu', label: t.compare.rows.psu },
    { key: 'cpu', label: t.compare.rows.cpu },
    { key: 'price', label: t.compare.rows.price },
  ];

  const anyInvalid = rows.some((row) => row.invalid);

  return (
    <div className="layout layout--stack">
      <section className="panel form-panel" aria-labelledby="mode-c-form-title">
        <div className="panel-head">
          <div>
            <span className="eyebrow">{t.modes.cKicker}</span>
            <h2 id="mode-c-form-title">{t.modes.c}</h2>
          </div>
          <p>{t.compare.subtitle}</p>
        </div>

        <div className="compare-load">
          <h3>{t.compare.sharedLoad}</h3>
          <div className="field-row">
            <ValidatedInput
              id="compare-context"
              label={t.labels.context}
              value={c.context}
              min={512}
              max={1_048_576}
              onChange={(value) => setC({ context: value })}
              hint={t.hints.context}
            />
            <ValidatedInput
              id="compare-users"
              label={t.labels.users}
              value={c.users}
              min={1}
              max={10_000}
              onChange={(value) => setC({ users: value })}
              hint={t.hints.users}
            />
            <div className="field">
              <label htmlFor="compare-profile">{t.labels.profile}</label>
              <select
                id="compare-profile"
                value={c.profile}
                onChange={(event) => setC({ profile: event.target.value as typeof c.profile })}
              >
                {PROFILES.map((profile) => (
                  <option key={profile} value={profile}>{t.profiles[profile]}</option>
                ))}
              </select>
            </div>
            <ValidatedInput
              id="compare-ram"
              label={t.labels.systemRam}
              value={c.systemRamGb}
              min={4}
              max={2048}
              suffix={t.units.gb}
              placeholder={t.placeholders.ramNotSet}
              onChange={(value) => setC({ systemRamGb: value })}
              hint={t.hints.systemRam}
            />
          </div>
        </div>

        {c.configs.map((config, index) => renderConfigForm(config, index))}

        <button
          type="button"
          className="button button--ghost compare-add"
          disabled={c.configs.length >= MAX_COMPARE_CONFIGS}
          onClick={addConfig}
        >
          {c.configs.length >= MAX_COMPARE_CONFIGS ? t.compare.maxReached : t.compare.add}
        </button>
      </section>

      <section className="panel compare-results" aria-labelledby="mode-c-results-title">
        <div className="panel-head">
          <div>
            <span className="eyebrow">{t.modes.cKicker}</span>
            <h2 id="mode-c-results-title">{t.compare.title}</h2>
          </div>
          {anyInvalid ? <p className="compare-incomplete-note">{t.compare.rowIncomplete}</p> : null}
        </div>

        <div className="compare-table-wrap">
          <table className="compare-table">
            <thead>
              <tr>
                <th scope="col">{t.compare.metric}</th>
                {rows.map((row, index) => (
                  <th scope="col" key={index}>
                    {t.compare.configLabel(index + 1)}
                    {row.gpuName ? <span className="compare-th-sub">{row.gpuName}</span> : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {metrics.map((metric) => (
                <tr key={metric.key}>
                  <th scope="row">{metric.label}</th>
                  {rows.map((row, index) => (
                    <td key={index}>{metricCell(row, metric.key)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { multiGpuAdvice, statusRank } from '../calc/fit';
import { PROFILE_SETTINGS, findDraftModel } from '../calc/core';
import { buildLaunchSnippets, type LaunchRequest } from '../calc/launch';
import { recommendPlatform } from '../calc/platform';
import { quantizationsForEngine } from '../data/loader';
import type { ModelEvaluation } from '../calc/fit';
import { useAppStore } from '../state/store';
import { validateModeA } from '../state/validation';
import { PROFILES } from '../state/forms';
import { useI18n } from '../i18n/useI18n';
import { LOCALE_TAG } from '../i18n/index';
import { gb, num, tokens } from './format';
import { FormErrors } from './FormErrors';
import { LaunchDialog } from './LaunchDialog';
import { ModelCard } from './ModelCard';
import { PlatformPanel } from './PlatformPanel';
import { SpeedChart } from './SpeedChart';
import { ValidatedInput } from './ValidatedInput';

// NO_FIT модели показываются отдельным блоком, поэтому в фильтр не входят.
type StatusFilter = 'all' | 'FITS_FULL' | 'FITS_TIGHT' | 'FITS_WITH_RAM';
type SortMode = 'status' | 'size-desc' | 'size-asc' | 'speed' | 'name';
type ViewMode = 'cards' | 'chart';

const STATUS_FILTER_ORDER: StatusFilter[] = ['all', 'FITS_FULL', 'FITS_TIGHT', 'FITS_WITH_RAM'];
const SORT_ORDER: SortMode[] = ['status', 'size-desc', 'size-asc', 'speed', 'name'];

const FIELD_ELEMENT_IDS: Record<string, string> = {
  gpuId: 'gpu',
  gpuCount: 'gpu-count',
  context: 'context',
  users: 'users',
  images: 'images',
  systemRamGb: 'ram-a',
  utilTarget: 'util',
  targetToks: 'target-a',
  engineId: 'engine',
  quantId: 'quant',
};

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ModeA() {
  const catalog = useAppStore((state) => state.catalog);
  const a = useAppStore((state) => state.a);
  const setA = useAppStore((state) => state.setA);
  const advanced = useAppStore((state) => state.advanced);
  const setAdvanced = useAppStore((state) => state.setAdvanced);
  const attempted = useAppStore((state) => state.attempted);
  const resultA = useAppStore((state) => state.resultA);
  const selectedModelId = useAppStore((state) => state.selectedModelId);
  const setSelectedModel = useAppStore((state) => state.setSelectedModel);
  const calculate = useAppStore((state) => state.calculate);
  const nudgeA = useAppStore((state) => state.nudgeA);
  const { locale, t } = useI18n();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortMode>('status');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [launchEval, setLaunchEval] = useState<ModelEvaluation | null>(null);

  const resultsRef = useRef<HTMLElement>(null);
  const platformRef = useRef<HTMLDivElement>(null);
  const lastResultRef = useRef<ModelEvaluation[] | null>(null);

  const validation = useMemo(
    () => (catalog ? validateModeA(a, catalog, t) : { errors: {}, warnings: {}, valid: false }),
    [a, catalog, t],
  );

  // Плавный скролл к результатам после каждого расчёта (особенважно на узких экранах).
  useEffect(() => {
    if (resultA && resultA !== lastResultRef.current) {
      lastResultRef.current = resultA;
      resultsRef.current?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }
  }, [resultA]);

  // При выборе модели прокручиваем к панели платформы — она рендерится над списком карточек.
  useEffect(() => {
    if (selectedModelId) {
      platformRef.current?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }
  }, [selectedModelId]);

  const fits = useMemo(() => resultA?.filter((item) => item.status !== 'NO_FIT') ?? [], [resultA]);

  const visibleFits = useMemo(() => {
    const filtered = statusFilter === 'all' ? fits : fits.filter((item) => item.status === statusFilter);
    const sorted = [...filtered];
    switch (sortBy) {
      case 'size-desc':
        sorted.sort((x, y) => y.model.params_total_b - x.model.params_total_b);
        break;
      case 'size-asc':
        sorted.sort((x, y) => x.model.params_total_b - y.model.params_total_b);
        break;
      case 'speed':
        sorted.sort((x, y) => y.speed.tokPerSeq - x.speed.tokPerSeq);
        break;
      case 'name':
        sorted.sort((x, y) => x.model.name.localeCompare(y.model.name, LOCALE_TAG[locale]));
        break;
      default:
        sorted.sort((x, y) => statusRank(x.status) - statusRank(y.status) || y.model.params_total_b - x.model.params_total_b);
    }
    return sorted;
  }, [fits, statusFilter, sortBy, locale]);

  if (!catalog) return null;

  const engine = catalog.engines.find((item) => item.id === a.engineId);
  const gpu = catalog.gpus.find((item) => item.id === a.gpuId);
  const quant = catalog.quantizations.find((item) => item.id === a.quantId);
  const quants = quantizationsForEngine(catalog, a.engineId);
  const gpus = gpu ? Array.from({ length: Number(a.gpuCount || 1) }, () => gpu) : [];
  const advice = gpus.length > 1 && engine ? multiGpuAdvice(gpus, engine, t) : null;
  const noFit = resultA?.filter((item) => item.status === 'NO_FIT') ?? [];
  // Движок с requires_arch не запустится на картах другой архитектуры (basalt → blackwell).
  const archMismatch =
    engine?.requires_arch && gpu?.arch && gpu.arch !== engine.requires_arch
      ? { required: engine.requires_arch, actual: gpu.arch }
      : null;
  const selected = resultA?.find((item) => item.model.id === selectedModelId) ?? null;

  const platform = selected
    ? recommendPlatform(
        {
          gpus,
          cpus: catalog.cpus,
          weightsGb: selected.full.weightsGb,
          weightsOffloadedGb: selected.weightsOffloadedGb,
          offloadRatio: selected.offloadRatio,
          unifiedMemory: gpu?.unified_memory,
          availableRamGb: a.systemRamGb === '' ? undefined : Number(a.systemRamGb),
        },
        t,
      )
    : null;

  // Конфигурация запуска для открытого диалога: параметры берутся из формы,
  // модель и квантизация — из выбранной карточки результата.
  const launchRequest: LaunchRequest | null =
    launchEval && engine
      ? {
          model: launchEval.model,
          quant: launchEval.quant,
          quantizations: catalog.quantizations,
          engines: catalog.engines,
          engineId: a.engineId,
          gpuCount: Number(a.gpuCount || 1),
          contextTokens: Number(a.context || 8192),
          users: Number(a.users || 1),
          utilTarget: a.utilTarget === '' ? engine.default_util_target : Number(a.utilTarget),
          offloadedLayers: launchEval.offload?.offloadedLayers ?? 0,
          useDSpark: a.useDSpark,
          draftModel: findDraftModel(catalog.models, launchEval.model.id),
        }
      : null;

  const visibleError = (field: string, value: unknown): string | undefined => {
    if (!validation.errors[field]) return undefined;
    if (attempted) return validation.errors[field];
    return value === '' || value === undefined ? undefined : validation.errors[field];
  };

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    calculate();
    if (!validation.valid) {
      const firstField = Object.keys(validation.errors)[0];
      const element = firstField ? document.getElementById(FIELD_ELEMENT_IDS[firstField] ?? '') : null;
      element?.focus();
    }
  };

  const first = resultA?.[0];
  const fullCount = resultA?.filter((item) => item.status === 'FITS_FULL').length ?? 0;
  const tightCount = resultA?.filter((item) => item.status === 'FITS_TIGHT').length ?? 0;
  const ramCount = resultA?.filter((item) => item.status === 'FITS_WITH_RAM').length ?? 0;

  const filterCounts: Record<StatusFilter, number> = {
    all: fits.length,
    FITS_FULL: fullCount,
    FITS_TIGHT: tightCount,
    FITS_WITH_RAM: ramCount,
  };

  // Применимость nudge-кнопок: скрываем действия, которые ничего не изменят.
  // lowerQuant — no-op только если уже на самой низкой квантизации (q3_k_m + llama.cpp),
  // иначе срабатывает fallback движка nudgeA.
  const contextValue = Number(a.context || 8192);
  const gpuCountValue = Number(a.gpuCount || 1);
  const currentQuant = quants.find((item) => item.id === a.quantId);
  const hasLowerQuantInFamily = quants.some(
    (item) => item.bytes_per_param < (currentQuant?.bytes_per_param ?? 1),
  );
  const onFallbackQuant = a.quantId === 'q3_k_m' && a.engineId === 'llama_cpp';
  const canLowerQuant = hasLowerQuantInFamily || !onFallbackQuant;
  const canLessContext = contextValue > 512;
  const canMoreGpu = gpuCountValue < 8;

  const chartTarget =
    a.targetToks !== '' && Number(a.targetToks) >= 1
      ? Number(a.targetToks)
      : PROFILE_SETTINGS[a.profile].targetToks;

  const gpuOptionLabel = (item: (typeof catalog.gpus)[number]) =>
    `${item.name} — ${num(item.vram_gb, 0, locale)} ${t.units.gb} · ${num(item.bandwidth_gbs, 0, locale)} ${t.units.gbS} · ${num(item.tdp_w, 0, locale)} ${t.units.w}`;

  // Логическая сортировка по мощности: sort_rank из каталога, при его отсутствии — по пропускной способности.
  const gpusByClass = (className: (typeof catalog.gpus)[number]['class']) =>
    catalog.gpus
      .filter((item) => item.class === className)
      .sort(
        (a, b) =>
          (a.sort_rank ?? Number.MAX_SAFE_INTEGER) - (b.sort_rank ?? Number.MAX_SAFE_INTEGER) ||
          b.bandwidth_gbs - a.bandwidth_gbs,
      );

  return (
    <div className="layout">
      <section className="panel form-panel" aria-labelledby="mode-a-form-title">
        <div className="panel-head">
          <div>
            <span className="eyebrow">{t.modes.aKicker}</span>
            <h2 id="mode-a-form-title">{t.modes.a}</h2>
          </div>
          <p>{t.hints.modeASubtitle}</p>
        </div>

        <form onSubmit={onSubmit} noValidate>
          <div className="field">
            <label htmlFor="gpu">{t.labels.gpu}</label>
            <select
              id="gpu"
              value={a.gpuId}
              aria-invalid={visibleError('gpuId', a.gpuId) ? true : undefined}
              aria-describedby={visibleError('gpuId', a.gpuId) ? 'gpu-error' : 'gpu-hint'}
              onChange={(event) => setA({ gpuId: event.target.value })}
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
            <p className="field-hint" id="gpu-hint">
              {gpu
                ? `${gpu.vendor} · ${gpu.arch ? `${gpu.arch} · ` : ''}${num(gpu.vram_gb, 0, locale)} ${t.units.gb} · ${num(gpu.bandwidth_gbs, 0, locale)} ${t.units.gbS} · ${num(gpu.tdp_w, 0, locale)} ${t.units.w}${gpu.unified_memory ? ' · unified memory' : ''}${gpu.rocm_support ? ' · ROCm' : ''}${gpu.xpu_support ? ' · XPU' : ''}`
                : t.hints.gpuCatalog}
            </p>
            {visibleError('gpuId', a.gpuId) ? <p className="field-error" id="gpu-error" role="alert">{visibleError('gpuId', a.gpuId)}</p> : null}
          </div>

          <div className="field-row">
            <ValidatedInput
              id="gpu-count"
              label={t.labels.gpuCount}
              value={a.gpuCount}
              min={1}
              max={8}
              onChange={(value) => setA({ gpuCount: value })}
              error={visibleError('gpuCount', a.gpuCount)}
              hint={t.hints.gpuCount}
            />
            <div className="field">
              <label htmlFor="profile">{t.labels.profile}</label>
              <select
                id="profile"
                value={a.profile}
                onChange={(event) => setA({ profile: event.target.value as typeof a.profile })}
              >
                {PROFILES.map((profile) => (
                  <option key={profile} value={profile}>{t.profiles[profile]}</option>
                ))}
              </select>
              <p className="field-hint">
                {a.profile === 'embeddings' ? t.hints.imagesEmbeddings : t.hints.profile}
              </p>
            </div>
          </div>

          <div className="field-row">
            <ValidatedInput
              id="context"
              label={t.labels.context}
              value={a.context}
              min={1}
              max={1_048_576}
              onChange={(value) => setA({ context: value })}
              error={visibleError('context', a.context)}
              warning={a.context !== '' && Number(a.context) < 512 ? validation.warnings.context : undefined}
              hint={t.hints.context}
            />
            <ValidatedInput
              id="users"
              label={t.labels.users}
              value={a.users}
              min={1}
              max={10_000}
              onChange={(value) => setA({ users: value })}
              error={visibleError('users', a.users)}
              warning={a.users !== '' && Number(a.users) > 1000 ? validation.warnings.users : undefined}
              hint={t.hints.users}
            />
          </div>

          <ValidatedInput
            id="images"
            label={t.labels.images}
            value={a.images}
            min={0}
            max={32}
            step={1}
            onChange={(value) => setA({ images: value })}
            error={visibleError('images', a.images)}
            hint={t.hints.images}
          />

          <ValidatedInput
            id="ram-a"
            label={t.labels.systemRam}
            value={a.systemRamGb}
            min={4}
            max={2048}
            suffix={t.units.gb}
            placeholder={t.placeholders.ramNotSet}
            onChange={(value) => setA({ systemRamGb: value })}
            error={visibleError('systemRamGb', a.systemRamGb)}
            hint={t.hints.systemRam}
          />

          <div className="chips" aria-label={t.hints.contextQuickAria}>
            {[4096, 8192, 32768, 131072, 262144, 524288, 1048576].map((value) => (
              <button
                key={value}
                type="button"
                className={`chip${Number(a.context) === value ? ' chip--active' : ''}`}
                onClick={() => setA({ context: value })}
              >
                {tokens(value)}
              </button>
            ))}
          </div>

          <div className="field checkbox-field">
            <label htmlFor="dspark-a">
              <input
                id="dspark-a"
                type="checkbox"
                checked={a.useDSpark}
                onChange={(event) => setA({ useDSpark: event.target.checked })}
              />
              <span>{t.dspark.label}</span>
            </label>
            <p className="field-hint">{t.hints.dsparkA}</p>
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="engine">{t.labels.engine}</label>
              <select
                id="engine"
                value={a.engineId}
                aria-invalid={visibleError('engineId', a.engineId) ? true : undefined}
                aria-describedby={visibleError('engineId', a.engineId) ? 'engine-error' : undefined}
                onChange={(event) => setA({ engineId: event.target.value })}
              >
                {catalog.engines.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
              <p className="field-hint">{locale === 'en' ? engine?.notes_en ?? engine?.notes : engine?.notes}</p>
              {visibleError('engineId', a.engineId) ? <p className="field-error" id="engine-error" role="alert">{visibleError('engineId', a.engineId)}</p> : null}
            </div>
            <div className="field">
              <label htmlFor="quant">{t.labels.quant}</label>
              <select
                id="quant"
                value={a.quantId}
                aria-invalid={visibleError('quantId', a.quantId) ? true : undefined}
                aria-describedby={visibleError('quantId', a.quantId) ? 'quant-error' : undefined}
                onChange={(event) => setA({ quantId: event.target.value })}
              >
                {quants.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
              <p className="field-hint">{locale === 'en' ? quant?.description_en ?? quant?.description : quant?.description}</p>
              {visibleError('quantId', a.quantId) ? <p className="field-error" id="quant-error" role="alert">{visibleError('quantId', a.quantId)}</p> : null}
            </div>
          </div>

          <details
            className="advanced"
            open={advanced}
            onToggle={(event) => setAdvanced(event.currentTarget.open)}
          >
            <summary>{t.labels.advanced}</summary>
            <div className="field-row">
              <ValidatedInput
                id="util"
                label={t.labels.utilTarget}
                value={a.utilTarget}
                min={0.8}
                max={0.95}
                step={0.01}
                inputMode="decimal"
                placeholder={engine ? String(engine.default_util_target) : '0.90'}
                onChange={(value) => setA({ utilTarget: value })}
                error={visibleError('utilTarget', a.utilTarget)}
                hint={engine ? t.hints.utilDefault(engine.default_util_target, engine.name) : undefined}
              />
              <ValidatedInput
                id="target-a"
                label={t.labels.targetToks}
                value={a.targetToks}
                min={1}
                max={1000}
                placeholder={t.placeholders.targetNotSet}
                onChange={(value) => setA({ targetToks: value })}
                error={visibleError('targetToks', a.targetToks)}
                hint={a.targetToks === '' ? t.hints.targetOptional(PROFILE_SETTINGS[a.profile].targetToks) : t.hints.targetSet}
              />
            </div>
          </details>

          {attempted && !validation.valid ? <FormErrors errors={validation.errors} fieldIds={FIELD_ELEMENT_IDS} /> : null}

          <div className="form-actions">
            <button type="submit" className="button button--primary">
              {t.actions.calculate}
            </button>
            {!validation.valid ? (
              <span className="muted">{t.hints.pressCalculate(t.actions.calculate)}</span>
            ) : (
              <span className="muted">
                {t.results.summaryLine(
                  gpus.length,
                  gpu?.name ?? 'GPU',
                  quant?.name ?? '',
                  tokens(Number(a.context)),
                )}
                {a.useDSpark ? ' · DSpark' : ''}
              </span>
            )}
          </div>
        </form>
      </section>

      <section className="results" ref={resultsRef} aria-labelledby="mode-a-results-title">
        <div className="results-head">
          <div>
            <span className="eyebrow">{t.results.eyebrow}</span>
            <h2 id="mode-a-results-title">{t.results.aTitle}</h2>
          </div>
          {fits.length > 0 ? (
            <div className="view-toggle" role="group" aria-label={t.results.viewAria}>
              <button
                type="button"
                className={`view-toggle-button${viewMode === 'cards' ? ' active' : ''}`}
                aria-pressed={viewMode === 'cards'}
                onClick={() => setViewMode('cards')}
              >
                {t.results.cards}
              </button>
              <button
                type="button"
                className={`view-toggle-button${viewMode === 'chart' ? ' active' : ''}`}
                aria-pressed={viewMode === 'chart'}
                onClick={() => setViewMode('chart')}
              >
                {t.results.chart}
              </button>
            </div>
          ) : null}
        </div>

        {advice?.warning ? (
          <div className="notice notice--warn" role="note">
            <strong>{gpus.length} GPU: {advice.interconnect === 'pcie' ? t.results.pcieNoNvlink : advice.interconnect}</strong>
            <p>{advice.warning}</p>
            {advice.recommendation ? <p>{advice.recommendation}</p> : null}
          </div>
        ) : null}
        {advice?.recommendation && !advice.warning ? (
          <div className="notice notice--info" role="note">
            <strong>{gpus.length} GPU: {advice.interconnect}</strong>
            <p>{advice.recommendation}</p>
          </div>
        ) : null}

        {archMismatch && engine ? (
          <div className="notice notice--warn" role="note">
            <strong>{t.arch.title(engine.name, archMismatch.required)}</strong>
            <p>{t.arch.body(archMismatch.actual, archMismatch.required)}</p>
          </div>
        ) : null}

        {resultA && first ? (
          <>
            <div className="summary" aria-live="polite">
              <div className="summary-main">
                <strong>{fits.length}</strong>
                <span>{t.results.modelsFit(fits.length, resultA.length)}</span>
              </div>
              <div className="summary-chips">
                <span className="badge badge--ok">{t.statusBadge.full(fullCount)}</span>
                <span className="badge badge--tight">{t.statusBadge.tight(tightCount)}</span>
                <span className="badge badge--ram">{t.statusBadge.offload(ramCount)}</span>
                <span className="badge badge--bad">{t.statusBadge.noFit(noFit.length)}</span>
              </div>
              <dl className="summary-specs">
                <div><dt>{t.results.vramBudget}</dt><dd>{gb(first.full.vramTotalGb, locale)}</dd></div>
                <div><dt>{t.results.physical}</dt><dd>{gb(first.full.vramPhysicalGb, locale)}</dd></div>
                <div><dt>util_target</dt><dd>{num(first.full.utilTarget, 2, locale)}</dd></div>
                <div><dt>{t.results.interconnect}</dt><dd>{first.full.interconnect}</dd></div>
              </dl>
            </div>

            {platform ? (
              <div className="selected-platform" ref={platformRef}>
                <PlatformPanel platform={platform} />
              </div>
            ) : null}

            {fits.length === 0 ? (
              <div className="empty-state" role="status">
                <h3>{t.states.noResults}</h3>
                <p>{t.results.emptyTry}</p>
                <div className="empty-actions">
                  <button
                    type="button"
                    className="button"
                    disabled={!canLowerQuant}
                    title={canLowerQuant ? t.results.nudgeLowerQuantOn : t.results.nudgeLowerQuantOff}
                    onClick={() => nudgeA('lowerQuant')}
                  >
                    {t.actions.lowerQuant}
                  </button>
                  <button
                    type="button"
                    className="button"
                    disabled={!canLessContext}
                    title={canLessContext ? t.results.nudgeLessContextOn : t.results.nudgeLessContextOff}
                    onClick={() => nudgeA('lessContext')}
                  >
                    {t.actions.lessContext}
                  </button>
                  <button
                    type="button"
                    className="button"
                    disabled={!canMoreGpu}
                    title={canMoreGpu ? t.results.nudgeMoreGpuOn : t.results.nudgeMoreGpuOff}
                    onClick={() => nudgeA('moreGpu')}
                  >
                    {t.actions.addGpu}
                  </button>
                </div>
              </div>
            ) : (
              <>
                {viewMode === 'cards' ? (
                  <div className="results-toolbar">
                    <div className="chips" role="group" aria-label={t.statusFilter.aria}>
                      {STATUS_FILTER_ORDER.map((filter) => (
                        <button
                          key={filter}
                          type="button"
                          className={`chip${statusFilter === filter ? ' chip--active' : ''}`}
                          aria-pressed={statusFilter === filter}
                          onClick={() => setStatusFilter(filter)}
                        >
                          {t.statusFilter[filter]} · {filterCounts[filter]}
                        </button>
                      ))}
                    </div>
                    <div className="field results-sort">
                      <label htmlFor="sort-a">{t.sort.label}</label>
                      <select
                        id="sort-a"
                        value={sortBy}
                        onChange={(event) => setSortBy(event.target.value as SortMode)}
                      >
                        {SORT_ORDER.map((mode) => (
                          <option key={mode} value={mode}>{t.sort[sortKey(mode)]}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : null}

                {viewMode === 'chart' ? (
                  <SpeedChart evaluations={visibleFits} targetToks={chartTarget} />
                ) : visibleFits.length === 0 ? (
                  <div className="empty-state" role="status">
                    <p>{t.results.filterEmpty}</p>
                  </div>
                ) : (
                  <div className="cards">
                    {visibleFits.map((evaluation) => (
                      <ModelCard
                        key={`${evaluation.model.id}-${evaluation.quant.id}`}
                        evaluation={evaluation}
                        selected={selectedModelId === evaluation.model.id}
                        onSelect={setSelectedModel}
                        onLaunch={setLaunchEval}
                        gpuName={gpu?.name}
                      />
                    ))}
                  </div>
                )}
              </>
            )}

            {noFit.length > 0 ? (
              <details className="no-fit">
                <summary>{t.results.noFitTitle(noFit.length)}</summary>
                <div className="no-fit-list">
                  {noFit.map((evaluation) => (
                    <NoFitRow key={evaluation.model.id} evaluation={evaluation} />
                  ))}
                </div>
              </details>
            ) : null}
          </>
        ) : (
          <div className="empty-state empty-state--intro" role="status">
            <h3>{t.results.introTitle}</h3>
            <p>{t.states.emptyA}</p>
            <p className="muted">{t.hints.modeAIntro}</p>
          </div>
        )}
      </section>

      {launchRequest && launchEval ? (
        <LaunchDialog
          modelId={launchEval.model.id}
          modelName={launchEval.model.name}
          snippets={buildLaunchSnippets(launchRequest, t.launch.comments)}
          onClose={() => setLaunchEval(null)}
        />
      ) : null}
    </div>
  );
}

function sortKey(mode: SortMode): 'status' | 'sizeDesc' | 'sizeAsc' | 'speed' | 'name' {
  switch (mode) {
    case 'size-desc':
      return 'sizeDesc';
    case 'size-asc':
      return 'sizeAsc';
    default:
      return mode;
  }
}

function NoFitRow({ evaluation }: { evaluation: ModelEvaluation }) {
  const { locale, t } = useI18n();
  const reason =
    evaluation.reason !== 'OK'
      ? t.noFitReasons[evaluation.reason as keyof typeof t.noFitReasons]
      : '';
  return (
    <div className="no-fit-row">
      <div>
        <strong>{evaluation.model.name}</strong>
        <span>
          {num(evaluation.model.params_total_b, 1, locale)}B · {evaluation.quant.name}
        </span>
      </div>
      <div className="no-fit-metrics">
        <span>{t.labels.weights} {gb(evaluation.full.weightsGb, locale)}</span>
        <span>{t.labels.kv} {gb(evaluation.full.kvRequiredGb, locale)}</span>
        <span>{reason}</span>
      </div>
    </div>
  );
}
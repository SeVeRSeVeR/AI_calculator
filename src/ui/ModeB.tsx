import { useEffect, useMemo, useRef, useState } from 'react';
import { PROFILE_SETTINGS, findDraftModel } from '../calc/core';
import type { Recommendation } from '../calc/configs';
import type { HardwareConfig } from '../calc/configs';
import { buildLaunchSnippets, type LaunchRequest } from '../calc/launch';
import { engineForQuant } from '../data/loader';
import { useAppStore } from '../state/store';
import { validateModeB } from '../state/validation';
import { PROFILES } from '../state/forms';
import { useI18n } from '../i18n/useI18n';
import { num, tokens } from './format';
import { ConfigCard } from './ConfigCard';
import { FormErrors } from './FormErrors';
import { LaunchDialog } from './LaunchDialog';
import { ValidatedInput } from './ValidatedInput';

const FIELD_ELEMENT_IDS: Record<string, string> = {
  modelId: 'model',
  context: 'context-b',
  users: 'users-b',
  images: 'images-b',
  targetToks: 'target-b',
  quantId: 'quant-b',
  systemRamGb: 'ram-b',
};

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ModeB() {
  const catalog = useAppStore((state) => state.catalog);
  const b = useAppStore((state) => state.b);
  const setB = useAppStore((state) => state.setB);
  const attempted = useAppStore((state) => state.attempted);
  const resultB = useAppStore((state) => state.resultB);
  const calculate = useAppStore((state) => state.calculate);
  const applyBPatch = useAppStore((state) => state.applyBPatch);
  const { locale, t } = useI18n();

  const resultsRef = useRef<HTMLElement>(null);
  const lastResultRef = useRef<typeof resultB>(null);
  const [launchConfig, setLaunchConfig] = useState<HardwareConfig | null>(null);

  const model = catalog?.models.find((item) => item.id === b.modelId);
  const validation = useMemo(
    () => (catalog ? validateModeB(b, catalog, model, t) : { errors: {}, warnings: {}, valid: false }),
    [b, catalog, model, t],
  );

  // Плавный скролл к результатам после каждого расчёта.
  useEffect(() => {
    if (resultB && resultB !== lastResultRef.current) {
      lastResultRef.current = resultB;
      resultsRef.current?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }
  }, [resultB]);

  if (!catalog) return null;

  const engine = engineForQuant(catalog, b.quantId);
  const dense = catalog.models
    .filter((item) => !item.is_draft && !item.moe && item.status === 'released')
    .sort((x, y) => x.params_total_b - y.params_total_b);
  const moe = catalog.models
    .filter((item) => !item.is_draft && item.moe && item.status === 'released')
    .sort((x, y) => x.params_total_b - y.params_total_b);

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

  const applyRecommendation = (recommendation: Recommendation) => {
    applyBPatch(recommendation.patch);
  };

  // Конфигурация запуска для открытого диалога: параметры результата Mode B
  // + конкретная аппаратная карточка (число GPU, offload-слои).
  const launchRequest: LaunchRequest | null =
    launchConfig && resultB && resultB.status === 'OK'
      ? {
          model: resultB.model,
          quant: resultB.quant,
          quantizations: catalog.quantizations,
          engines: catalog.engines,
          engineId: resultB.engine.id,
          gpuCount: launchConfig.gpuCount,
          contextTokens: resultB.contextTokens,
          users: resultB.users,
          utilTarget: resultB.engine.default_util_target,
          offloadedLayers: launchConfig.offloadedLayers,
          useDSpark: b.useDSpark,
          draftModel: findDraftModel(catalog.models, resultB.model.id),
        }
      : null;

  return (
    <div className="layout">
      <section className="panel form-panel" aria-labelledby="mode-b-form-title">
        <div className="panel-head">
          <div>
            <span className="eyebrow">{t.modes.bKicker}</span>
            <h2 id="mode-b-form-title">{t.modes.b}</h2>
          </div>
          <p>{t.hints.modeBSubtitle}</p>
        </div>

        <form onSubmit={onSubmit} noValidate>
          <div className="field">
            <label htmlFor="model">{t.labels.model}</label>
            <select
              id="model"
              value={b.modelId}
              aria-invalid={visibleError('modelId', b.modelId) ? true : undefined}
              aria-describedby={visibleError('modelId', b.modelId) ? 'model-error' : 'model-hint'}
              onChange={(event) => setB({ modelId: event.target.value })}
            >
              <option value="">{t.placeholders.model}</option>
              <optgroup label={t.optgroups.dense}>
                {dense.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — {num(item.params_total_b, 1, locale)}B · {tokens(item.max_context)} ctx
                  </option>
                ))}
              </optgroup>
              <optgroup label={t.optgroups.moe}>
                {moe.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — {num(item.params_total_b, 1, locale)}B total / {num(item.params_active_b, 1, locale)}B active · {tokens(item.max_context)} ctx
                  </option>
                ))}
              </optgroup>
            </select>
            <p className="field-hint" id="model-hint">
              {model
                ? `${model.vendor} · ${t.modelCard.layers(model.n_layers)} · ${model.n_kv_heads} KV-heads · head_dim ${model.head_dim} · ${model.license}`
                : t.hints.modelMoE}
            </p>
            {visibleError('modelId', b.modelId) ? <p className="field-error" id="model-error" role="alert">{visibleError('modelId', b.modelId)}</p> : null}
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="quant-b">{t.labels.quant}</label>
              <select
                id="quant-b"
                value={b.quantId}
                onChange={(event) => setB({ quantId: event.target.value })}
              >
                <optgroup label={t.optgroups.gpuServer}>
                  {catalog.quantizations.filter((item) => item.family === 'gpu').map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </optgroup>
                <optgroup label={t.optgroups.gguf}>
                  {catalog.quantizations.filter((item) => item.family === 'gguf').map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </optgroup>
                <optgroup label={t.optgroups.nvfp4}>
                  {catalog.quantizations.filter((item) => item.family === 'nvfp4').map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </optgroup>
              </select>
              <p className="field-hint">
                {engine.offload_supported
                  ? t.hints.engineAutoOffload(engine.name)
                  : t.hints.engineAutoNoOffload(engine.name)}
              </p>
            </div>
            <div className="field">
              <label htmlFor="profile-b">{t.labels.profile}</label>
              <select
                id="profile-b"
                value={b.profile}
                onChange={(event) => setB({ profile: event.target.value as typeof b.profile })}
              >
                {PROFILES.map((profile) => (
                  <option key={profile} value={profile}>{t.profiles[profile]}</option>
                ))}
              </select>
              <p className="field-hint">
                {b.profile === 'embeddings'
                  ? t.hints.embeddingsProfile
                  : t.hints.profileRecommended(PROFILE_SETTINGS[b.profile].targetToks)}
              </p>
            </div>
          </div>

          <div className="field-row">
            <ValidatedInput
              id="context-b"
              label={t.labels.context}
              value={b.context}
              min={1}
              max={model?.max_context ?? 1_048_576}
              onChange={(value) => setB({ context: value })}
              error={visibleError('context', b.context)}
              warning={b.context !== '' && Number(b.context) < 512 ? validation.warnings.context : undefined}
              hint={model ? t.hints.modelMax(model.max_context) : t.hints.modelPickFirst}
            />
            <ValidatedInput
              id="users-b"
              label={t.labels.users}
              value={b.users}
              min={1}
              max={10_000}
              onChange={(value) => setB({ users: value })}
              error={visibleError('users', b.users)}
              warning={b.users !== '' && Number(b.users) > 1000 ? validation.warnings.users : undefined}
              hint={t.hints.users}
            />
          </div>

          {/* Поле изображений показываем только для мультимодальных моделей. */}
          {model?.modality === 'multimodal' ? (
            <ValidatedInput
              id="images-b"
              label={t.labels.images}
              value={b.images}
              min={0}
              max={32}
              step={1}
              onChange={(value) => setB({ images: value })}
              error={visibleError('images', b.images)}
              hint={t.hints.images}
            />
          ) : null}

          <ValidatedInput
            id="target-b"
            label={t.labels.targetToks}
            value={b.targetToks}
            min={1}
            max={1000}
            onChange={(value) => setB({ targetToks: value })}
            error={visibleError('targetToks', b.targetToks)}
            hint={t.hints.targetB}
          />

          <ValidatedInput
            id="ram-b"
            label={t.labels.systemRam}
            value={b.systemRamGb}
            min={4}
            max={2048}
            suffix={t.units.gb}
            placeholder={t.placeholders.ramNotSet}
            onChange={(value) => setB({ systemRamGb: value })}
            error={visibleError('systemRamGb', b.systemRamGb)}
            hint={t.hints.systemRam}
          />

          <div className="field checkbox-field">
            <label htmlFor="dspark-b">
              <input
                id="dspark-b"
                type="checkbox"
                checked={b.useDSpark}
                onChange={(event) => setB({ useDSpark: event.target.checked })}
              />
              <span>{t.dspark.label}</span>
            </label>
            <p className="field-hint">{t.hints.dsparkB}</p>
          </div>

          {model ? (
            <div className="model-summary">
              <strong>{model.name}</strong>
              <span>
                {num(model.params_total_b, 1, locale)}B total · {num(model.params_active_b, 1, locale)}B active ·{' '}
                {tokens(model.max_context)} ctx · {model.license} ·{' '}
                {model.commercial_ok ? t.modelCard.licenseOk : t.modelCard.licenseLimited}
              </span>
              <a href={model.geometry_source} target="_blank" rel="noreferrer noopener">
                {t.modelCard.configJson}
              </a>
            </div>
          ) : null}

          {attempted && !validation.valid ? <FormErrors errors={validation.errors} fieldIds={FIELD_ELEMENT_IDS} /> : null}

          <div className="form-actions">
            <button type="submit" className="button button--primary">
              {t.actions.calculate}
            </button>
            {!validation.valid ? (
              <span className="muted">{t.hints.pressCalculate(t.actions.calculate)}</span>
            ) : (
              <span className="muted">
                {model?.name} · {engine.name} · {t.results.readyToCalculate}
              </span>
            )}
          </div>
        </form>
      </section>

      <section className="results" ref={resultsRef} aria-labelledby="mode-b-results-title">
        <div className="results-head">
          <div>
            <span className="eyebrow">{t.results.eyebrow}</span>
            <h2 id="mode-b-results-title">{t.results.bTitle}</h2>
          </div>
        </div>

        {resultB ? (
          resultB.status === 'IMPOSSIBLE' ? (
            <div className="impossible" role="status">
              <span className="badge badge--bad">IMPOSSIBLE</span>
              <h3>{t.states.impossible}</h3>
              <p>{resultB.reason}</p>
              <p className="muted">{t.results.impossibleNote}</p>
              {resultB.recommendations.length > 0 ? (
                <div className="recommendations">
                  <h4>{t.results.whatToChange}</h4>
                  {resultB.recommendations.map((recommendation) => (
                    <button
                      key={`${recommendation.kind}-${recommendation.label}`}
                      type="button"
                      className="recommendation"
                      onClick={() => applyRecommendation(recommendation)}
                    >
                      <strong>{recommendation.label}</strong>
                      <span>{recommendation.description}</span>
                    </button>
                  ))}
                </div>
              ) : null}
              {resultB.min ? (
                <p className="muted">
                  {t.results.minExistsButNotOptimal(resultB.min.gpuCount, resultB.min.gpu.name)}
                </p>
              ) : null}
            </div>
          ) : (
            <>
              <div className="summary summary--b" aria-live="polite">
                <div className="summary-main">
                  <strong>{resultB.maxEqualsOptimal ? '2' : '3'}</strong>
                  <span>
                    {t.results.configsCount(
                      resultB.maxEqualsOptimal ? ` (${t.results.maxNotNeeded})` : '',
                    )}
                  </span>
                </div>
                <dl className="summary-specs">
                  <div><dt>{t.labels.model}</dt><dd>{resultB.model.name}</dd></div>
                  <div><dt>{t.labels.quant}</dt><dd>{resultB.quant.name}</dd></div>
                  <div><dt>{t.labels.engine}</dt><dd>{resultB.engine.name}</dd></div>
                  <div><dt>{t.results.context}</dt><dd>{tokens(resultB.contextTokens)}</dd></div>
                  <div><dt>{t.results.users}</dt><dd>{resultB.users}</dd></div>
                  <div><dt>{t.results.target}</dt><dd>{resultB.targetToks} tok/s</dd></div>
                  {b.useDSpark ? <div><dt>DSpark</dt><dd>{t.dspark.enabled}</dd></div> : null}
                </dl>
              </div>

              <div className="cards cards--configs">
                {resultB.min ? <ConfigCard config={resultB.min} onLaunch={setLaunchConfig} /> : null}
                {resultB.optimal ? <ConfigCard config={resultB.optimal} collapsed={resultB.maxEqualsOptimal} onLaunch={setLaunchConfig} /> : null}
                {resultB.max ? <ConfigCard config={resultB.max} onLaunch={setLaunchConfig} /> : null}
              </div>

              {resultB.maxEqualsOptimal ? (
                <p className="notice notice--info" role="note">
                  <strong>{t.results.maxNotNeeded}.</strong> {t.results.maxEqualsOptimalNote}
                </p>
              ) : null}
            </>
          )
        ) : (
          <div className="empty-state empty-state--intro" role="status">
            <h3>{t.results.introTitle}</h3>
            <p>{t.states.emptyB}</p>
            <p className="muted">{t.hints.modeBIntro}</p>
          </div>
        )}
      </section>

      {resultB && launchRequest && launchConfig ? (
        <LaunchDialog
          modelId={resultB.model.id}
          modelName={resultB.model.name}
          snippets={buildLaunchSnippets(launchRequest, t.launch.comments)}
          onClose={() => setLaunchConfig(null)}
        />
      ) : null}
    </div>
  );
}
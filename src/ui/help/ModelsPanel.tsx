import { useMemo, useRef, useState } from 'react';
import { weightsGb } from '../../calc/core';
import type { Model } from '../../data/types';
import { getModelsGuides, type ModelGuide, type ModelTask } from '../../content/models';
import { useI18n } from '../../i18n/useI18n';
import { useAppStore } from '../../state/store';
import {
  SPEED_ORDER,
  VRAM_ORDER,
  inSpeedRange,
  inVramRange,
  type SpeedRange,
  type VramRange,
} from './modelFilters';

const TASK_ORDER: ModelTask[] = ['code', 'agents', 'reasoning', 'chat', 'multimodal', 'embeddings', 'draft'];

interface ModelsPanelProps {
  /** Закрыть справку: кнопка «открыть в калькуляторе» сначала закрывает оверлей. */
  onClose: () => void;
}

interface PanelRow {
  guide: ModelGuide;
  model: Model;
}

/** Интерактивный раздел справки «Каталог моделей»: фильтры, плюсы/минусы, ссылки, сравнение. */
export function ModelsPanel({ onClose }: ModelsPanelProps) {
  const { locale, t } = useI18n();
  const catalog = useAppStore((state) => state.catalog);
  const setMode = useAppStore((state) => state.setMode);
  const setB = useAppStore((state) => state.setB);
  const [task, setTask] = useState<ModelTask | 'all'>('all');
  const [vramRange, setVramRange] = useState<VramRange>('all');
  const [speedRange, setSpeedRange] = useState<SpeedRange>('all');
  const [compare, setCompare] = useState<string[]>([]);
  const compareRef = useRef<HTMLDivElement>(null);

  const guides = useMemo(() => getModelsGuides(locale), [locale]);

  const rows = useMemo<PanelRow[]>(() => {
    if (!catalog) return [];
    const byId = new Map(catalog.models.map((model) => [model.id, model]));
    return guides
      .map((guide) => {
        const model = byId.get(guide.id);
        return model ? { guide, model } : null;
      })
      .filter((row): row is PanelRow => row !== null);
  }, [guides, catalog]);

  const q4 = catalog?.quantizations.find((item) => item.id === 'q4_k_m');

  // Фильтры комбинируются: направление + VRAM весов Q4 + прокси скорости.
  const filteredRows = useMemo(() => {
    const weightsOf = (model: Model) => (q4 ? weightsGb(model, q4) : null);
    return rows.filter((row) => {
      if (task !== 'all' && !row.guide.tasks.includes(task)) return false;
      if (!inVramRange(weightsOf(row.model), vramRange)) return false;
      if (!inSpeedRange(row.model.params_active_b, speedRange)) return false;
      return true;
    });
  }, [rows, task, vramRange, speedRange, q4]);

  const toggleCompare = (id: string) => {
    setCompare((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : current.length >= 3
          ? current
          : [...current, id],
    );
  };

  const openInCalculator = (model: Model) => {
    onClose();
    setMode('b');
    setB({ modelId: model.id });
  };

  // Сравнение строится от полного списка: смена фильтра не должна
  // выбрасывать отмеченные модели из таблицы.
  const compared = useMemo(() => {
    const byId = new Map(rows.map((row) => [row.model.id, row]));
    return compare.map((id) => byId.get(id)).filter((row): row is PanelRow => row !== null);
  }, [compare, rows]);

  return (
    <div className="models-panel">
      <div className="models-filters" role="group" aria-label={t.models.filtersAria}>
        <button
          type="button"
          className={`chip${task === 'all' ? ' chip--active' : ''}`}
          aria-pressed={task === 'all'}
          onClick={() => setTask('all')}
        >
          {t.models.all}
        </button>
        {TASK_ORDER.map((item) => (
          <button
            key={item}
            type="button"
            className={`chip${task === item ? ' chip--active' : ''}`}
            aria-pressed={task === item}
            onClick={() => setTask(item)}
          >
            {t.models.tasks[item]}
          </button>
        ))}
      </div>

      <div className="models-filter-row">
        <span className="models-filter-label">{t.models.vramLabel}</span>
        <div className="models-filters models-filters--sub" role="group" aria-label={t.models.vramAria}>
          {VRAM_ORDER.map((item) => (
            <button
              key={item}
              type="button"
              className={`chip${vramRange === item ? ' chip--active' : ''}`}
              aria-pressed={vramRange === item}
              onClick={() => setVramRange(item)}
            >
              {t.models.vram[item]}
            </button>
          ))}
        </div>
      </div>

      <div className="models-filter-row">
        <span className="models-filter-label">{t.models.speedLabel}</span>
        <div className="models-filters models-filters--sub" role="group" aria-label={t.models.speedAria}>
          {SPEED_ORDER.map((item) => (
            <button
              key={item}
              type="button"
              className={`chip${speedRange === item ? ' chip--active' : ''}`}
              aria-pressed={speedRange === item}
              onClick={() => setSpeedRange(item)}
            >
              {t.models.speed[item]}
            </button>
          ))}
        </div>
        <p className="muted models-speed-hint">{t.models.speedHint}</p>
      </div>

      <p className="muted models-compare-hint">{t.models.compareHint}</p>

      {compared.length >= 2 ? (
        <div className="help-table-wrap models-compare" ref={compareRef}>
          <table>
            <thead>
              <tr>
                <th>{t.models.compareTitle}</th>
                {compared.map((row) => (
                  <th key={row.model.id}>{row.model.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{t.models.params}</td>
                {compared.map((row) => (
                  <td key={row.model.id}>
                    {row.model.params_total_b}B
                    {row.model.moe ? ` / ${row.model.params_active_b}B act` : ''}
                  </td>
                ))}
              </tr>
              <tr>
                <td>{t.models.ctx}</td>
                {compared.map((row) => (
                  <td key={row.model.id}>{row.model.max_context}</td>
                ))}
              </tr>
              <tr>
                <td>{t.models.weightsQ4}</td>
                {compared.map((row) => (
                  <td key={row.model.id}>{q4 ? `${weightsGb(row.model, q4).toFixed(1)} ГБ` : '—'}</td>
                ))}
              </tr>
              <tr>
                <td>{t.models.directions}</td>
                {compared.map((row) => (
                  <td key={row.model.id}>{row.guide.tasks.map((item) => t.models.tasks[item]).join(', ')}</td>
                ))}
              </tr>
            </tbody>
          </table>
          <button type="button" className="button button--ghost" onClick={() => setCompare([])}>
            {t.models.compareClear}
          </button>
        </div>
      ) : null}

      {filteredRows.length === 0 ? (
        <div className="help-empty" role="status">
          {t.models.noModels}
        </div>
      ) : (
        <div className="models-list">
          {filteredRows.map(({ guide, model }) => (
            <article className="model-card" key={model.id}>
              <header className="model-card-head">
                <h4>
                  {model.name} <span className="muted">{model.vendor}</span>
                </h4>
                <div className="model-badges">
                  {guide.tasks.map((item) => (
                    <span className="model-badge" key={item}>
                      {t.models.tasks[item]}
                    </span>
                  ))}
                  <span className="model-badge model-badge--modality">
                    {t.models.modality[model.modality ?? 'text']}
                  </span>
                </div>
              </header>

              <p>{guide.summary}</p>

              <p className="model-meta muted">
                {t.models.params}: {model.params_total_b}B
                {model.moe ? ` (${model.params_active_b}B act)` : ''} · {t.models.ctx}: {model.max_context} ·{' '}
                {t.models.weightsQ4}: {q4 ? `${weightsGb(model, q4).toFixed(1)} ГБ` : '—'}
              </p>

              <div className="model-proscons">
                <div>
                  <h5>{t.models.pros}</h5>
                  <ul>
                    {guide.pros.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h5>{t.models.cons}</h5>
                  <ul>
                    {guide.cons.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {guide.facts?.benchmarks?.length || guide.facts?.hf || guide.facts?.docs ? (
                <div className="model-links">
                  {guide.facts?.hf ? (
                    <a href={guide.facts.hf} target="_blank" rel="noreferrer">
                      Hugging Face
                    </a>
                  ) : null}
                  {guide.facts?.docs ? (
                    <a href={guide.facts.docs} target="_blank" rel="noreferrer">
                      Docs
                    </a>
                  ) : null}
                  {guide.facts?.extra_links?.map((link) => (
                    <a href={link.url} target="_blank" rel="noreferrer" key={link.url}>
                      {link.label}
                    </a>
                  ))}
                  {guide.facts?.benchmarks?.map((benchmark) => (
                    <a href={benchmark.url} target="_blank" rel="noreferrer" key={benchmark.name + benchmark.url} title={locale === 'en' ? benchmark.note_en : benchmark.note_ru}>
                      {t.models.benchmarks}: {benchmark.name}
                    </a>
                  ))}
                </div>
              ) : null}

              <footer className="model-card-actions">
                <label className="model-compare-toggle">
                  <input
                    type="checkbox"
                    checked={compare.includes(model.id)}
                    disabled={!compare.includes(model.id) && compare.length >= 3}
                    onChange={() => toggleCompare(model.id)}
                  />
                  {compare.includes(model.id) ? t.models.compareOn : t.models.compare}
                </label>
                {/* Draft-модели недоступны в режиме B — кнопка была бы тупиком. */}
                {model.is_draft ? null : (
                  <button type="button" className="button" onClick={() => openInCalculator(model)}>
                    {t.models.openCalc}
                  </button>
                )}
              </footer>
            </article>
          ))}
        </div>
      )}

      {compare.length >= 2 ? (
        <button
          type="button"
          className="models-jump"
          onClick={() => compareRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        >
          ↑ {t.models.jumpToCompare} · {compare.length}
        </button>
      ) : null}
    </div>
  );
}
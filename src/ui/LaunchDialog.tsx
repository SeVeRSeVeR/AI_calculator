import { useEffect, useMemo, useRef, useState } from 'react';
import type { LaunchSnippet } from '../calc/launch';
import { useI18n } from '../i18n/useI18n';
import { CodeBlock } from './help/CodeBlock';

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

interface LaunchDialogProps {
  /** id модели из каталога — используется в имени файла. */
  modelId: string;
  modelName: string;
  snippets: LaunchSnippet[];
  onClose: () => void;
}

/**
 * Модальный диалог «Конфигурация запуска»: вкладки по движкам, блок кода
 * с копированием, скачивание файла. Escape и клик по подложке закрывают,
 * Tab зациклен внутри диалога, прокрутка фона заблокирована.
 */
export function LaunchDialog({ modelId, modelName, snippets, onClose }: LaunchDialogProps) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDivElement>(null);
  const downOnOverlay = useRef(false);
  const [activeId, setActiveId] = useState(() => snippets.find((item) => item.active)?.engineId ?? snippets[0]?.engineId ?? '');

  const active = useMemo(
    () => snippets.find((item) => item.engineId === activeId) ?? snippets[0],
    [snippets, activeId],
  );

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Фокус — на кнопку закрытия (первый элемент диалога в порядке Tab).
    dialogRef.current?.querySelector<HTMLElement>('.launch-close')?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (element) => !element.hasAttribute('disabled'),
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  /** Стрелки между вкладками движков (роль tablist). */
  const onTabKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const index = snippets.findIndex((item) => item.engineId === activeId);
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = snippets[(index + delta + snippets.length) % snippets.length];
    if (next) {
      setActiveId(next.engineId);
      dialogRef.current?.querySelector<HTMLElement>(`[data-engine="${next.engineId}"]`)?.focus();
    }
  };

  const download = () => {
    if (!active) return;
    const extension = active.lang === 'yaml' ? 'yaml' : 'sh';
    const blob = new Blob([active.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${modelId}-${active.engineId}.${extension}`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="launch-overlay"
      onMouseDown={(event) => {
        downOnOverlay.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (downOnOverlay.current && event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="launch-dialog"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="launch-title"
      >
        <header className="launch-head">
          <div>
            <h2 id="launch-title">{t.launch.title}</h2>
            <p className="launch-model">{t.launch.subtitle(modelName)}</p>
          </div>
          <button
            type="button"
            className="button button--ghost launch-close"
            aria-label={t.launch.close}
            onClick={onClose}
          >
            ×
          </button>
        </header>

        <div className="launch-tabs" role="tablist" aria-label={t.launch.engineTabsAria} onKeyDown={onTabKeyDown}>
          {snippets.map((snippet) => (
            <button
              key={snippet.engineId}
              type="button"
              role="tab"
              id={`launch-tab-${snippet.engineId}`}
              data-engine={snippet.engineId}
              aria-selected={snippet.engineId === active?.engineId}
              aria-controls="launch-panel"
              tabIndex={snippet.engineId === active?.engineId ? 0 : -1}
              className={`launch-tab${snippet.engineId === active?.engineId ? ' active' : ''}`}
              onClick={() => setActiveId(snippet.engineId)}
            >
              {snippet.engineName}
            </button>
          ))}
        </div>

        <div className="launch-body" id="launch-panel" role="tabpanel" aria-labelledby={`launch-tab-${active?.engineId}`}>
          {active ? (
            <>
              <CodeBlock code={active.code} lang={active.lang} copyLabel={t.launch.copy} copiedLabel={t.launch.copied} />
              <p className="launch-note">{(t.launch.notes as Record<string, string>)[active.engineId]}</p>
            </>
          ) : null}
          <p className="muted launch-disclaimer">{t.launch.disclaimer}</p>
        </div>

        <footer className="launch-actions">
          <button type="button" className="button button--primary" onClick={download}>
            {t.launch.download}
          </button>
          <button type="button" className="button button--ghost" onClick={onClose}>
            {t.launch.close}
          </button>
        </footer>
      </div>
    </div>
  );
}
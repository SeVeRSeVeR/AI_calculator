import { useEffect, useMemo, useRef, useState } from 'react';
import { getHelpContent, searchHelp } from '../../content/help';
import type { HelpBlock } from '../../content/help';
import { useI18n } from '../../i18n/useI18n';
import type { HelpRouteController } from '../../state/help';
import { CodeBlock } from './CodeBlock';
import { ModelsPanel } from './ModelsPanel';
import './help.css';

function entryAnchor(sectionId: string, entryId: string): string {
  return `help-entry-${sectionId}-${entryId}`;
}

interface HelpViewProps {
  /** Контроллер роута из App: единственный экземпляр useHelpRoute(). */
  route: HelpRouteController;
}

export function HelpView({ route }: HelpViewProps) {
  const { locale } = useI18n();
  const content = getHelpContent(locale);
  const [query, setQuery] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);

  const sections = useMemo(() => searchHelp(content, query), [content, query]);
  const activeSection =
    sections.find((section) => section.id === route.section) ?? sections[0] ?? null;
  const activeEntry =
    activeSection?.entries.find((entry) => entry.id === route.entry) ?? activeSection?.entries[0] ?? null;

  // Escape закрывает справку; блокируем прокрутку фона.
  const closeHelp = route.close;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeHelp();
    };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [closeHelp]);

  // Фокус на заголовок при открытии.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  // Прокрутка к активной записи при смене хэша.
  const activeSectionId = activeSection?.id ?? null;
  const activeEntryId = activeEntry?.id ?? null;
  useEffect(() => {
    if (!activeSectionId || !activeEntryId) return;
    const element = document.getElementById(entryAnchor(activeSectionId, activeEntryId));
    element?.scrollIntoView({ block: 'start', behavior: 'auto' });
  }, [activeSectionId, activeEntryId]);

  const renderBlock = (block: HelpBlock, index: number) => {
    switch (block.type) {
      case 'p':
        return <p key={index}>{block.text}</p>;
      case 'list':
        return (
          <ul key={index}>
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{item}</li>
            ))}
          </ul>
        );
      case 'code':
        return (
          <CodeBlock
            key={index}
            code={block.code}
            lang={block.lang}
            copyLabel={content.copyCommand}
            copiedLabel={content.copied}
          />
        );
      case 'table':
        return (
          <div className="help-table-wrap" key={index}>
            <table>
              <thead>
                <tr>
                  {block.head.map((cell, cellIndex) => (
                    <th key={cellIndex}>{cell}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {row.map((cell, cellIndex) => (
                      <td key={cellIndex}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      case 'note':
        return (
          <p className="help-note" key={index}>
            {block.text}
          </p>
        );
    }
  };

  return (
    <div className="help-view" role="dialog" aria-modal="true" aria-labelledby="help-title">
      <div className="help-shell">
        <header className="help-header">
          <div>
            <h2 id="help-title" ref={headingRef} tabIndex={-1}>
              {content.title}
            </h2>
            <p className="muted">{content.subtitle}</p>
          </div>
          <div className="help-header-actions">
            <button type="button" className="button button--ghost" onClick={route.close}>
              {content.backToCalc}
            </button>
            <button type="button" className="button button--ghost" onClick={route.close} aria-label={content.close}>
              ×
            </button>
          </div>
        </header>

        <div className="help-search">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={content.searchPlaceholder}
            aria-label={content.searchPlaceholder}
          />
          {query.trim() ? (
            <span className="muted help-results-count">
              {content.resultsCount(sections.filter((section) => !section.interactive).length)}
            </span>
          ) : null}
        </div>

        {query.trim() && sections.every((section) => section.interactive) ? (
          <div className="help-empty" role="status">
            {content.noResults}
          </div>
        ) : null}
        {sections.length === 0 ? (
          <div className="help-empty" role="status">
            {content.noResults}
          </div>
        ) : (
          <div className="help-layout">
            <nav className="help-nav" aria-label={content.title}>
              {sections.map((section) => (
                <div className="help-nav-section" key={section.id}>
                  {section.interactive ? (
                    <button
                      type="button"
                      className={`help-nav-title help-nav-title--button${activeSection?.id === section.id ? ' active' : ''}`}
                      aria-current={activeSection?.id === section.id ? 'true' : undefined}
                      onClick={() => route.navigate(section.id)}
                    >
                      {section.title}
                      <span className="help-nav-title-arrow" aria-hidden="true">›</span>
                    </button>
                  ) : (
                    <span className="help-nav-title">{section.title}</span>
                  )}
                  {section.entries.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      className={`help-nav-entry${activeSection?.id === section.id && activeEntry?.id === entry.id ? ' active' : ''}`}
                      aria-current={activeSection?.id === section.id && activeEntry?.id === entry.id ? 'true' : undefined}
                      onClick={() => route.navigate(section.id, entry.id)}
                    >
                      {entry.title}
                    </button>
                  ))}
                </div>
              ))}
            </nav>

            <article className="help-article">
              {activeSection?.interactive ? (
                <>
                  {activeSection.intro ? <p className="help-intro">{activeSection.intro}</p> : null}
                  <ModelsPanel onClose={route.close} />
                </>
              ) : null}
              {activeSection?.intro && !activeSection.interactive ? (
                <p className="help-intro">{activeSection.intro}</p>
              ) : null}
              {activeEntry ? (
                <section
                  id={entryAnchor(activeSection.id, activeEntry.id)}
                  className="help-entry"
                  aria-labelledby={`help-heading-${activeEntry.id}`}
                >
                  <h3 id={`help-heading-${activeEntry.id}`}>{activeEntry.title}</h3>
                  {activeEntry.blocks.map(renderBlock)}
                </section>
              ) : null}
            </article>
          </div>
        )}
      </div>
    </div>
  );
}
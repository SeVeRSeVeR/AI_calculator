import { useEffect, useRef, useState } from 'react';
import { CALC_VERSION } from './calc/core';
import { useI18n } from './i18n/useI18n';
import { useAppStore } from './state/store';
import { useHelpRoute } from './state/help';
import { useTheme } from './state/theme';
import { Disclaimer } from './ui/Disclaimer';
import { HelpView } from './ui/help/HelpView';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { MoonIcon, SunIcon } from './ui/icons';
import { ModeA } from './ui/ModeA';
import { ModeB } from './ui/ModeB';
import { ModeC } from './ui/ModeC';

const repo = __REPO_URL__.replace(/\/$/, '');

function docHref(file: string): string {
  if (repo) return `${repo}/blob/main/${file}`;
  return `${import.meta.env.BASE_URL}docs/${file}`;
}

export function App() {
  const status = useAppStore((state) => state.status);
  const error = useAppStore((state) => state.error);
  const catalog = useAppStore((state) => state.catalog);
  const mode = useAppStore((state) => state.mode);
  const setMode = useAppStore((state) => state.setMode);
  const load = useAppStore((state) => state.load);
  const resetAll = useAppStore((state) => state.resetAll);
  const getShareUrl = useAppStore((state) => state.getShareUrl);
  const notice = useAppStore((state) => state.notice);
  const dismissNotice = useAppStore((state) => state.dismissNotice);
  const locale = useAppStore((state) => state.locale);
  const setLocale = useAppStore((state) => state.setLocale);
  const helpRoute = useHelpRoute();
  const { theme, toggle } = useTheme();
  const { t } = useI18n();

  const [toast, setToast] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const timer = useRef<number | null>(null);
  const resetBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 3200);
  };

  const copyLink = async () => {
    const url = getShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      showToast(t.states.copied);
      window.history.replaceState(null, '', url);
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = url;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast(t.states.copied);
        window.history.replaceState(null, '', url);
      } catch {
        showToast(t.states.copyFailed);
      }
    }
  };

  const reset = () => {
    setConfirmOpen(true);
  };

  const confirmReset = () => {
    setConfirmOpen(false);
    resetAll();
    showToast(t.actions.toastReset);
    resetBtnRef.current?.focus();
  };

  /** Закрытие модалки с возвратом фокуса на кнопку-триггер (клавиатурная доступность). */
  const closeConfirm = () => {
    setConfirmOpen(false);
    resetBtnRef.current?.focus();
  };

  return (
    <div className="app">
      <a className="skip-link" href="#main">{t.actions.skipLink}</a>

      <header className="site-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">λ</span>
          <div>
            <h1>{t.appTitle}</h1>
            <p>{t.appSubtitle}{t.subtitleSuffix}</p>
          </div>
        </div>
        <div className="header-actions">
          <div className="locale-switch" role="group" aria-label={t.locale.label}>
            <button
              type="button"
              className={`locale-button${locale === 'ru' ? ' active' : ''}`}
              aria-pressed={locale === 'ru'}
              lang="ru"
              onClick={() => setLocale('ru')}
            >
              {t.locale.ru}
            </button>
            <button
              type="button"
              className={`locale-button${locale === 'en' ? ' active' : ''}`}
              aria-pressed={locale === 'en'}
              lang="en"
              onClick={() => setLocale('en')}
            >
              {t.locale.en}
            </button>
          </div>
          <button
            type="button"
            className="button button--ghost header-help"
            aria-label={t.help.aria}
            onClick={() => helpRoute.navigate()}
          >
            {t.help.label}
          </button>
          <button type="button" className="button button--ghost header-copy" onClick={copyLink}>
            {t.actions.copyLink}
          </button>
          <button ref={resetBtnRef} type="button" className="button button--ghost header-reset" onClick={reset}>
            {t.actions.reset}
          </button>
          <button
            type="button"
            className="button button--ghost theme-toggle"
            aria-label={theme === 'dark' ? t.actions.themeToLight : t.actions.themeToDark}
            title={theme === 'dark' ? t.actions.themeToLight : t.actions.themeToDark}
            onClick={toggle}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </header>

      <nav className="mode-tabs" aria-label={t.modes.tabsAria} role="tablist">
        <button
          type="button"
          role="tab"
          id="tab-a"
          aria-selected={mode === 'a'}
          aria-controls="panel-a"
          className={`mode-tab${mode === 'a' ? ' active' : ''}`}
          onClick={() => setMode('a')}
        >
          <span className="mode-tab-kicker">{t.modes.aKicker}</span>
          <span>{t.modes.a}</span>
        </button>
        <button
          type="button"
          role="tab"
          id="tab-b"
          aria-selected={mode === 'b'}
          aria-controls="panel-b"
          className={`mode-tab${mode === 'b' ? ' active' : ''}`}
          onClick={() => setMode('b')}
        >
          <span className="mode-tab-kicker">{t.modes.bKicker}</span>
          <span>{t.modes.b}</span>
        </button>
        <button
          type="button"
          role="tab"
          id="tab-c"
          aria-selected={mode === 'c'}
          aria-controls="panel-c"
          className={`mode-tab${mode === 'c' ? ' active' : ''}`}
          onClick={() => setMode('c')}
        >
          <span className="mode-tab-kicker">{t.modes.cKicker}</span>
          <span>{t.modes.c}</span>
        </button>
      </nav>

      <main id="main">
        {status === 'loading' || status === 'idle' ? (
          <div className="panel loading-panel" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            <p>{t.states.catalogLoading}</p>
          </div>
        ) : status === 'error' ? (
          <div className="panel error-panel" role="alert">
            <h2>{t.states.catalogError}</h2>
            <p>{error}</p>
            <p className="muted">{t.app.errorHint}</p>
            <button type="button" className="button button--primary" onClick={() => void load()}>
              {t.actions.retry}
            </button>
          </div>
        ) : mode === 'a' ? (
          <div id="panel-a" role="tabpanel" aria-labelledby="tab-a">
            <ModeA />
          </div>
        ) : mode === 'b' ? (
          <div id="panel-b" role="tabpanel" aria-labelledby="tab-b">
            <ModeB />
          </div>
        ) : (
          <div id="panel-c" role="tabpanel" aria-labelledby="tab-c">
            <ModeC />
          </div>
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-meta">
          <span>{t.app.catalogVersion(catalog?.catalogVersion ?? '—')}</span>
          <span>{t.app.formulasVersion(CALC_VERSION)}</span>
          <span>{t.app.build(__BUILD_DATE__)}</span>
          <span>{t.app.collectedAt(catalog?.collectedAt ?? '—')}</span>
        </div>
        <nav className="footer-links" aria-label={t.app.docsAria}>
          <a href={docHref('README.md')}>README</a>
          <a href={docHref('ASSUMPTIONS.md')}>ASSUMPTIONS</a>
          <a href={docHref('DATA_SOURCES.md')}>DATA_SOURCES</a>
          <a href={docHref('LICENSE')}>MIT License</a>
          {repo ? <a href={repo}>{t.app.repo}</a> : null}
        </nav>
        <Disclaimer />
      </footer>

      <div className="toast-stack" aria-live="polite" aria-atomic="true">
        {notice ? (
          <div className="toast toast--warn">
            <span>{notice}</span>
            <button type="button" aria-label={t.actions.closeNotice} onClick={dismissNotice}>×</button>
          </div>
        ) : null}
        {toast ? (
          <div className="toast">
            <span>{toast}</span>
            <button type="button" aria-label={t.actions.closeNotice} onClick={() => setToast(null)}>×</button>
          </div>
        ) : null}
      </div>

      {helpRoute.open ? <HelpView route={helpRoute} /> : null}

      {confirmOpen ? (
        <ConfirmDialog
          title={t.actions.resetTitle}
          message={t.actions.confirmReset}
          confirmLabel={t.actions.resetConfirm}
          cancelLabel={t.actions.cancel}
          onConfirm={confirmReset}
          onCancel={closeConfirm}
        />
      ) : null}
    </div>
  );
}
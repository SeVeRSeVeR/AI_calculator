import { useEffect, useRef, useState } from 'react';

export type Theme = 'dark' | 'light';

/** Ключ синхронизирован с анти-flicker скриптом в index.html. */
const STORAGE_KEY = 'ai-calc-theme';

/** Цвет системного UI браузера (meta theme-color) под каждую тему. */
const META_COLOR: Record<Theme, string> = {
  dark: '#0b1020',
  light: '#f8fafc',
};

function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function readStored(): Theme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

/** Стартовая тема: ручной выбор из localStorage, иначе системная. */
export function initialTheme(): Theme {
  return readStored() ?? systemTheme();
}

/**
 * Тема оформления: применяет data-theme к <html> и обновляет meta theme-color.
 * Слушает системные изменения, пока пользователь не сделал ручной выбор:
 * toggle пишет в localStorage, а при недоступном хранилище ручной выбор
 * защищён внутриигровым флагом (системная смена его не перезатрёт).
 */
export function useTheme(): { theme: Theme; toggle: () => void } {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const manualChoice = useRef(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', META_COLOR[theme]);
  }, [theme]);

  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = () => {
      if (manualChoice.current || readStored()) return;
      setTheme(systemTheme());
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const toggle = () => {
    manualChoice.current = true;
    setTheme((previous) => {
      const next: Theme = previous === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* localStorage может быть недоступен — тема применится до перезагрузки */
      }
      return next;
    });
  };

  return { theme, toggle };
}
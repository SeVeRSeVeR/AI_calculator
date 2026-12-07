// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { initialTheme, useTheme } from '../src/state/theme';

type Listener = () => void;

/** Подменяет window.matchMedia: управляет prefers-color-scheme из теста. */
function stubMedia(prefersLight: boolean) {
  const listeners = new Set<Listener>();
  const state = { matches: prefersLight };
  const mql = {
    get matches() {
      return state.matches;
    },
    media: '(prefers-color-scheme: light)',
    addEventListener: (_type: string, cb: Listener) => listeners.add(cb),
    removeEventListener: (_type: string, cb: Listener) => listeners.delete(cb),
  };
  vi.stubGlobal('matchMedia', () => mql);
  return {
    setSystem(light: boolean) {
      state.matches = light;
      for (const cb of listeners) cb();
    },
  };
}

describe('тема оформления', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = '#0b1020';
    document.head.appendChild(meta);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.head.querySelector('meta[name="theme-color"]')?.remove();
  });

  it('46. initialTheme: системная тема без ручного выбора; localStorage перекрывает систему', () => {
    const sys = stubMedia(false);
    expect(initialTheme()).toBe('dark');
    sys.setSystem(true);
    expect(initialTheme()).toBe('light');
    localStorage.setItem('ai-calc-theme', 'dark');
    expect(initialTheme()).toBe('dark');
  });

  it('47. useTheme: data-theme и meta theme-color при монтировании и toggle; запись в localStorage', () => {
    stubMedia(false);
    const { result } = renderHook(() => useTheme());
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#0b1020');

    act(() => result.current.toggle());
    expect(result.current.theme).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#f8fafc');
    expect(localStorage.getItem('ai-calc-theme')).toBe('light');
  });

  it('48. Системная смена темы следует за ОС до ручного выбора и не действует после', () => {
    const sys = stubMedia(false);
    const { result } = renderHook(() => useTheme());

    act(() => sys.setSystem(true));
    expect(result.current.theme).toBe('light'); // ручного выбора ещё не было

    act(() => result.current.toggle()); // ручной выбор → dark
    expect(result.current.theme).toBe('dark');

    act(() => sys.setSystem(true)); // ОС «светлая» — ручной выбор главнее
    expect(result.current.theme).toBe('dark');
  });

  it('49. Недоступный localStorage: toggle применяет тему, ручной выбор защищён от системной смены', () => {
    const sys = stubMedia(false);
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    });
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe('dark'); // чтение хранилища падает → системная

    act(() => result.current.toggle());
    expect(result.current.theme).toBe('light');

    act(() => sys.setSystem(false)); // системная «тёмная» не перезатирает ручной выбор
    expect(result.current.theme).toBe('light');
  });
});
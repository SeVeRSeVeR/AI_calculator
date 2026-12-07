import { useCallback, useEffect, useState } from 'react';

export const HELP_HASH_PREFIX = '#help';

export interface HelpRoute {
  open: boolean;
  section: string | null;
  entry: string | null;
}

/** Полный контроллер хэш-роута помощи: состояние + действия. */
export type HelpRouteController = HelpRoute & {
  navigate: (section?: string, entry?: string) => void;
  close: () => void;
};

export function parseHash(hash: string): HelpRoute | null {
  if (!hash.startsWith(`${HELP_HASH_PREFIX}/`)) return null;
  const [, section, entry] = hash.split('/');
  if (!section) return null;
  return { open: true, section, entry: entry ?? null };
}

export function buildHelpHash(section?: string, entry?: string): string {
  if (!section) return `${HELP_HASH_PREFIX}/choose`;
  return entry ? `${HELP_HASH_PREFIX}/${section}/${entry}` : `${HELP_HASH_PREFIX}/${section}`;
}

/**
 * Хэш-роутинг HELP-раздела: `#help/<section>/<entry>`.
 * Живёт на hashchange, поэтому ссылки «правильно» работают с клавиатуры и извне.
 * Вызывать один раз на приложение (в App) и передавать контроллер вниз:
 * локальные экземпляры хука рассинхронизируются, т.к. replaceState не даёт hashchange.
 */
export function useHelpRoute(): HelpRouteController {
  const [route, setRoute] = useState<HelpRoute | null>(() =>
    typeof window === 'undefined' ? null : parseHash(window.location.hash),
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onHashChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((section?: string, entry?: string) => {
    if (typeof window === 'undefined') return;
    window.location.hash = buildHelpHash(section, entry);
  }, []);

  const close = useCallback(() => {
    if (typeof window === 'undefined') return;
    // Пустой хэш: replaceState, чтобы в истории не оставалась запись #help.
    const url = new URL(window.location.href);
    url.hash = '';
    window.history.replaceState(null, '', url.toString());
    setRoute(null);
  }, []);

  return {
    open: route?.open ?? false,
    section: route?.section ?? null,
    entry: route?.entry ?? null,
    navigate,
    close,
  };
}
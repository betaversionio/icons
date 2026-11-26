import { useSyncExternalStore } from 'react';

/** True when the media query matches. Always false during SSR and hydration. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', onChange);
      return () => m.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

const noop = () => () => {};
/** False on the server and during hydration, true after: for UI that depends on client-only state. */
export const useMounted = () => useSyncExternalStore(noop, () => true, () => false);

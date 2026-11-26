'use client';

import { useCallback, useMemo } from 'react';
import { createParser, parseAsInteger, parseAsString, parseAsStringLiteral, throttle, useQueryStates } from 'nuqs';
import { icons, sets } from '@betaversion/icons';
import { DEFAULT_VIEW, Gallery, type ViewPatch, type ViewState } from '@/components/gallery';
import { ANIMATIONS, BACKDROPS, DEFAULT_LOOK, VARIANTS, type Backdrop } from '@/lib/options';

/** A colour in the URL as 6 hex digits without '#': ?p=7C3AED */
const hex = createParser({
  parse: (v) => (/^[0-9a-f]{6}$/i.test(v) ? `#${v.toUpperCase()}` : null),
  serialize: (v: string) => v.replace(/^#/, '').toUpperCase(),
  eq: (a, b) => a.toUpperCase() === b.toUpperCase(),
});

const SIZE = { min: 80, max: 200 };

/**
 * Every view is a shareable link, e.g.
 *   ?icon=developer/deploy&p=7C3AED&s=10B981&style=flat
 * Defaults are left out of the URL, so a plain visit stays clean.
 */
const parsers = {
  q: parseAsString.withDefault(''),
  set: parseAsString,
  icon: parseAsString,
  p: hex.withDefault(DEFAULT_LOOK.primary),
  s: hex.withDefault(DEFAULT_LOOK.secondary),
  style: parseAsStringLiteral(VARIANTS.map((v) => v.value)).withDefault(DEFAULT_LOOK.variant),
  anim: parseAsStringLiteral(ANIMATIONS).withDefault(DEFAULT_LOOK.animation),
  bg: parseAsStringLiteral(Object.keys(BACKDROPS) as Backdrop[]).withDefault(DEFAULT_LOOK.backdrop),
  size: parseAsInteger.withDefault(DEFAULT_LOOK.size),
};

/** The gallery, with its state read from and written to the URL. Needs a Suspense boundary. */
export function GalleryWithUrl() {
  // replace: tweaking colours shouldn't fill the back button; throttle: colour drags and typing.
  const [url, setUrl] = useQueryStates(parsers, { history: 'replace', clearOnDefault: true, limitUrlUpdates: throttle(200) });

  const state = useMemo<ViewState>(
    () => ({
      query: url.q,
      // Unknown ids in a hand-edited link fall back instead of showing an empty page.
      set: url.set && sets.some((s) => s.id === url.set) ? url.set : null,
      icon: url.icon && icons.some((i) => i.id === url.icon) ? url.icon : null,
      look: {
        primary: url.p,
        secondary: url.s,
        variant: url.style,
        animation: url.anim,
        backdrop: url.bg,
        size: Math.min(SIZE.max, Math.max(SIZE.min, url.size)),
      },
    }),
    [url],
  );

  const update = useCallback(
    (patch: ViewPatch) => {
      const l = patch.look ?? {};
      void setUrl({
        ...('query' in patch ? { q: patch.query } : {}),
        ...('set' in patch ? { set: patch.set } : {}),
        ...('icon' in patch ? { icon: patch.icon } : {}),
        ...('primary' in l ? { p: l.primary } : {}),
        ...('secondary' in l ? { s: l.secondary } : {}),
        ...('variant' in l ? { style: l.variant } : {}),
        ...('animation' in l ? { anim: l.animation } : {}),
        ...('backdrop' in l ? { bg: l.backdrop } : {}),
        ...('size' in l ? { size: l.size } : {}),
      });
    },
    [setUrl],
  );

  return <Gallery sets={sets} icons={icons} state={state} update={update} />;
}

/** The default view, used as the pre-rendered HTML (and Suspense fallback) before the URL is read. */
export function GalleryPreview() {
  return <Gallery sets={sets} icons={icons} state={DEFAULT_VIEW} update={() => {}} />;
}

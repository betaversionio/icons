import { icons, sets } from '@betaversion/icons';

/** Public URL of the site (no trailing slash). GitHub Pages by default; override for a custom domain. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://betaversionio.github.io/icons').replace(/\/$/, '');
/** basePath the site is served under ('' locally, '/icons' on GitHub Pages). */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export const NAME = 'BetaIcons';
export const TAGLINE = `${icons.length} recolourable 3D and flat icons`;
export const DESCRIPTION = `${icons.length} free 3D and flat SVG icons in ${sets.length} categories that take any two brand colours through CSS variables. Download SVG or PNG, or use the React and React Native components. MIT licensed.`;

export const LINKS = {
  github: 'https://github.com/betaversionio/icons',
  npm: 'https://www.npmjs.com/package/@betaversion/icons',
  npmReact: 'https://www.npmjs.com/package/@betaversion/icons-react',
  npmNative: 'https://www.npmjs.com/package/@betaversion/icons-react-native',
  /** Raw SVG files, served from the published npm package. */
  cdn: 'https://cdn.jsdelivr.net/npm/@betaversion/icons/svg',
};

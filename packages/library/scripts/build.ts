/**
 * Builds dist/ from catalog/*.json + svg/<set>/<key>.svg (+ <key>.flat.svg, the flat version):
 *   manifest.json  every set and icon (name, tags, SVG markup) — the website reads this
 *   index.js/.d.ts the same data as a typed module, plus iconSvg() to bake colours in
 *                  and iconLayers() to read the paths (used by @betaversion/icons-react and @betaversion/icons-react-native)
 * Icons in the catalog without an SVG yet are skipped (and counted).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const PKG = fileURLToPath(new URL('../', import.meta.url));

interface CatalogIcon { key: string; subject: string; tags?: string[] }
interface CatalogFile { title: string; description?: string; style: string; icons: CatalogIcon[] }

/** What the icon shows, from its catalog subject minus the instructions meant for the model. */
const describe = (subject: string) =>
  subject
    .replace(/,?\s*no (letters|mouse pointer|numbers|writing)[^,]*(,\s*no [^,]*)*$/i, '')
    .replace(/,?\s*no (letters|numbers|writing)[^,]*/gi, '')
    .trim();

const titleCase = (key: string) => key.split('-').map((w) => w[0]!.toUpperCase() + w.slice(1)).join(' ');
/** Component name in @betaversion/icons-react(-native): set + key in PascalCase, e.g. weather/partly-cloudy → WeatherPartlyCloudy.
 *  Public API like the ids themselves: renaming a set or key renames the component. */
const componentName = (set: string, key: string) => {
  const name = `${set}-${key}`.split('-').map((w) => w[0]!.toUpperCase() + w.slice(1)).join('');
  return /^[0-9]/.test(name) ? `Icon${name}` : name;
};

const sets = [];
const icons = [];
let pending = 0;
for (const file of readdirSync(`${ROOT}catalog`).filter((f) => f.endsWith('.json') && !f.startsWith('_')).sort()) {
  const id = file.replace(/\.json$/, '');
  const set = JSON.parse(readFileSync(`${ROOT}catalog/${file}`, 'utf8')) as CatalogFile;
  let count = 0;
  for (const icon of set.icons) {
    const svgFile = `${PKG}svg/${id}/${icon.key}.svg`;
    if (!existsSync(svgFile)) {
      pending++;
      continue;
    }
    icons.push({
      id: `${id}/${icon.key}`,
      set: id,
      key: icon.key,
      name: titleCase(icon.key),
      component: componentName(id, icon.key),
      style: set.style,
      tags: icon.tags ?? [],
      description: describe(icon.subject),
      svg: readFileSync(svgFile, 'utf8').trim(),
      flat: existsSync(svgFile.replace(/\.svg$/, '.flat.svg')) ? readFileSync(svgFile.replace(/\.svg$/, '.flat.svg'), 'utf8').trim() : null,
    });
    count++;
  }
  if (count) sets.push({ id, title: set.title, description: set.description ?? '', style: set.style, count });
}

const manifest = { generatedAt: new Date().toISOString(), sets, icons };
mkdirSync(`${PKG}dist`, { recursive: true });
writeFileSync(`${PKG}dist/manifest.json`, JSON.stringify(manifest));
writeFileSync(
  `${PKG}dist/index.js`,
  `const manifest = ${JSON.stringify(manifest)};
export const sets = manifest.sets;
export const icons = manifest.icons;
export const getIcon = (id) => icons.find((i) => i.id === id);
/** The icon's markup in a style: '3d' (default) or 'flat' (falls back to 3D if it has no flat version). */
export const iconMarkup = (icon, variant = '3d') => (variant === 'flat' && icon.flat) || icon.svg;
/** The icon's SVG with its two colours baked in (for downloads and places without CSS). */
export function iconSvg(icon, primary, secondary, variant = '3d') {
  return iconMarkup(icon, variant)
    .replace(/var\\(--icon-primary,\\s*[^)]*\\)/g, primary)
    .replace(/var\\(--icon-secondary,\\s*[^)]*\\)/g, secondary);
}
/** The icon's layers, bottom to top: which colour each path takes, its opacity and its outline. */
export function iconLayers(icon, variant = '3d') {
  return [...iconMarkup(icon, variant).matchAll(/<path ([^>]*)\\/>/g)].map(([, attrs]) => {
    const attr = (name) => attrs.match(new RegExp(\`(?:^|\\\\s)\${name}="([^"]*)"\`))?.[1];
    const fill = attr('fill');
    return {
      colour: fill.includes('--icon-primary') ? 'primary' : fill.includes('--icon-secondary') ? 'secondary' : fill,
      opacity: Number(attr('fill-opacity') ?? 1),
      d: attr('d'),
    };
  });
}
`,
);
writeFileSync(
  `${PKG}dist/index.d.ts`,
  `export interface IconSet { id: string; title: string; description: string; style: string; count: number }
export interface Icon {
  id: string;
  set: string;
  key: string;
  name: string;
  /** Component name in @betaversion/icons-react and @betaversion/icons-react-native, e.g. WeatherRain. */
  component: string;
  style: string;
  tags: string[];
  /** What the icon shows, e.g. "a small rocket taking off with a puff of smoke below it". */
  description: string;
  /** 3D SVG markup (colours from --icon-primary / --icon-secondary). */
  svg: string;
  /** Flat version traced from the same render, or null if it hasn't been traced yet. */
  flat: string | null;
}
export type IconVariant = '3d' | 'flat';
/** One path of an icon: 'primary' / 'secondary' take the brand colours, anything else is a literal colour. */
export interface IconLayer { colour: 'primary' | 'secondary' | (string & {}); opacity: number; d: string }
export declare const sets: IconSet[];
export declare const icons: Icon[];
export declare function getIcon(id: string): Icon | undefined;
export declare function iconMarkup(icon: Icon, variant?: IconVariant): string;
export declare function iconSvg(icon: Icon, primary: string, secondary: string, variant?: IconVariant): string;
export declare function iconLayers(icon: Icon, variant?: IconVariant): IconLayer[];
`,
);
console.log(`✔ ${icons.length} icons in ${sets.length} sets${pending ? ` (${pending} in the catalog not generated yet)` : ''}`);

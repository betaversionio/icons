import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

/** Repo root (tools/generator/src → ../../..). */
export const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
export const CATALOG = join(ROOT, 'catalog');
export const LIBRARY_SVG = join(ROOT, 'packages/library/svg');
export const CACHE = join(ROOT, '.cache');
/** Kept renders: the source art behind every library SVG. Committed, so icons can be
 *  re-traced (or traced into a new style) on any machine without the model. */
export const RENDERS = join(ROOT, 'renders');
export const VARIANTS = join(CACHE, 'variants');
/** Output of `pnpm icons image` (not icons; gitignored with the rest of .cache). */
export const IMAGES = join(CACHE, 'images');
export const PYTHON = fileURLToPath(new URL('../python/', import.meta.url));

export const svgPath = (set: string, key: string) => join(LIBRARY_SVG, set, `${key}.svg`);
/** The flat version traced from the same render: <key>.flat.svg next to the 3D <key>.svg (3d style only). */
export const flatPath = (svg: string) => svg.replace(/\.svg$/, '.flat.svg');
export const renderPath = (set: string, key: string) => join(RENDERS, set, `${key}.png`);
export const variantDir = (set: string, key: string) => join(VARIANTS, set, key);

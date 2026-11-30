/**
 * Writes the pre-coloured icons the README shows (docs/readme/*.svg; GitHub can't
 * apply the --icon-* CSS variables, so the "any colours" row needs colours baked in),
 * and regenerates the README's category table from the library.
 *
 *   pnpm --filter @betaversion/icons build && node tools/generator/scripts/readme-images.ts
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getIcon, iconSvg, sets, type Icon } from '../../../packages/library/dist/index.js';

const OUT = fileURLToPath(new URL('../../../docs/readme/', import.meta.url));
const ICONS = ['developer/deploy', 'ai/robot', 'payments/wallet', 'essentials/settings'];
const PALETTES = [
  { name: 'ocean', primary: '#2E6DFF', secondary: '#FF8A00' },
  { name: 'grape', primary: '#7C3AED', secondary: '#10B981' },
  { name: 'rose', primary: '#E11D48', secondary: '#F59E0B' },
  { name: 'slate', primary: '#334155', secondary: '#38BDF8' },
];

mkdirSync(OUT, { recursive: true });
for (const id of ICONS) {
  const icon = getIcon(id) as Icon;
  for (const p of PALETTES) {
    for (const variant of ['3d', 'flat'] as const) {
      const file = `${icon.set}-${icon.key}-${p.name}${variant === 'flat' ? '-flat' : ''}.svg`;
      writeFileSync(`${OUT}${file}`, iconSvg(icon, p.primary, p.secondary, variant));
    }
  }
}
console.log(`✔ ${ICONS.length * PALETTES.length * 2} images in docs/readme/`);

// Category table between the markers in README.md, two columns, biggest first.
const README = fileURLToPath(new URL('../../../README.md', import.meta.url));
const rows = [...sets].sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
const half = Math.ceil(rows.length / 2);
const table = ['| Category | Icons | | Category | Icons |', '|---|---:|---|---|---:|'];
for (let i = 0; i < half; i++) {
  const l = rows[i]!;
  const r = rows[i + half];
  table.push(`| ${l.title} | ${l.count} | | ${r?.title ?? ''} | ${r?.count ?? ''} |`);
}
const readme = readFileSync(README, 'utf8');
const next = readme.replace(/(<!-- categories:start[^\n]*-->\n)[\s\S]*?(<!-- categories:end -->)/, `$1${table.join('\n')}\n$2`);
if (next === readme && !readme.includes('categories:start')) throw new Error('README.md has no categories markers');
writeFileSync(README, next);
console.log(`✔ README category table: ${rows.length} categories, ${rows.reduce((n, s) => n + s.count, 0)} icons`);

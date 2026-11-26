/**
 * Writes the pre-coloured icons the README shows (docs/readme/*.svg). GitHub can't
 * apply the --icon-* CSS variables, so the "any colours" row needs colours baked in.
 *
 *   pnpm --filter @betaversion/icons build && node tools/generator/scripts/readme-images.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getIcon, iconSvg, type Icon } from '../../../packages/library/dist/index.js';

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

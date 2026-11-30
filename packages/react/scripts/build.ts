/**
 * Generates @betaversion/icons-react from @betaversion/icons:
 *   dist/runtime.js       IconProvider + the component factory (shared: one React context)
 *   dist/icons/<Name>.js  one file per icon, so `import X from '@betaversion/icons-react/<Name>'` loads only that icon
 *                         (matters where unused exports aren't dropped: Metro, dev servers)
 *   dist/index.js         re-exports everything, for `import { X } from '@betaversion/icons-react'`
 * plus .d.ts for each. Plain ESM with createElement (no JSX, no build step for consumers);
 * 3D and flat paths per icon, picked by the variant prop.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { icons, iconLayers, type Icon, type IconVariant } from '@betaversion/icons';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
// Layer colour → 0 primary, 1 secondary, else the literal colour.
const code = (c: string) => (c === 'primary' ? 0 : c === 'secondary' ? 1 : c);
const layers = (i: Icon, variant: IconVariant) => JSON.stringify(iconLayers(i, variant).map((l) => [code(l.colour), l.opacity, l.d]));

const RUNTIME_JS = `import { createContext, createElement as h, useContext } from 'react';

const Defaults = createContext({});

/** Default size and colours for every icon below it. Props on an icon still win. */
export function IconProvider({ primary, secondary, size, variant, children }) {
  return h(Defaults.Provider, { value: { primary, secondary, size, variant } }, children);
}

/** Internal: builds one icon component (used by dist/icons/*.js). */
export function icon(name, solid, flat) {
  function Icon({ size, primary, secondary, title, variant, ...props }) {
    const d = useContext(Defaults);
    const layers = (variant ?? d.variant) === 'flat' && flat ? flat : solid;
    // Unset colours fall back to the CSS variables, so a parent can recolour with CSS.
    const p = primary ?? d.primary ?? 'var(--icon-primary, #2E6DFF)';
    const s = secondary ?? d.secondary ?? 'var(--icon-secondary, #FF8A00)';
    const px = size ?? d.size ?? 24;
    return h(
      'svg',
      { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 100 100', width: px, height: px, role: title ? 'img' : undefined, 'aria-hidden': title ? undefined : true, ...props },
      title ? h('title', null, title) : null,
      layers.map(([c, o, path], i) => h('path', { key: i, fill: c === 0 ? p : c === 1 ? s : c, fillOpacity: o === 1 ? undefined : o, fillRule: 'evenodd', d: path })),
    );
  }
  Icon.displayName = name;
  return Icon;
}
`;

const RUNTIME_DTS = `import type { FC, ReactNode, SVGProps } from 'react';

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  /** Width and height (default 24, or the IconProvider's). */
  size?: number | string;
  /** Brand colour 1. Default: var(--icon-primary, #2E6DFF), so CSS can set it. */
  primary?: string;
  /** Brand colour 2. Default: var(--icon-secondary, #FF8A00). */
  secondary?: string;
  /** '3d' (default) or 'flat': the flat version traced from the same render. */
  variant?: IconVariant;
  /** Accessible name. Without it the icon is decorative (aria-hidden). */
  title?: string;
}
export type IconComponent = FC<IconProps>;

export type IconVariant = '3d' | 'flat';

export interface IconProviderProps {
  primary?: string;
  secondary?: string;
  size?: number | string;
  variant?: IconVariant;
  children?: ReactNode;
}
export declare function IconProvider(props: IconProviderProps): ReactNode;
`;

rmSync(DIST, { recursive: true, force: true });
mkdirSync(`${DIST}icons`, { recursive: true });
writeFileSync(`${DIST}runtime.js`, RUNTIME_JS);
writeFileSync(`${DIST}runtime.d.ts`, RUNTIME_DTS);

const index = [`export { IconProvider } from './runtime.js';`];
const indexDts = [`export * from './runtime.js';`];
for (const i of icons) {
  const C = i.component;
  writeFileSync(
    `${DIST}icons/${C}.js`,
    `import { icon } from '../runtime.js';\n\n/** ${i.name} (${i.id}) */\nconst ${C} = /* @__PURE__ */ icon('${C}', ${layers(i, '3d')}, ${i.flat ? layers(i, 'flat') : 'null'});\n\nexport { ${C} };\nexport default ${C};\n`,
  );
  writeFileSync(
    `${DIST}icons/${C}.d.ts`,
    `import type { IconComponent } from '../runtime.js';\n\n/** ${i.name} (${i.id}): ${i.description.replace(/\*\//g, '')} */\ndeclare const ${C}: IconComponent;\n\nexport { ${C} };\nexport default ${C};\n`,
  );
  index.push(`export { ${C} } from './icons/${C}.js';`);
  indexDts.push(`export { ${C} } from './icons/${C}.js';`);
}
writeFileSync(`${DIST}index.js`, index.join('\n') + '\n');
writeFileSync(`${DIST}index.d.ts`, indexDts.join('\n') + '\n');
console.log(`✔ @betaversion/icons-react: ${icons.length} components (+ one entry per icon)`);

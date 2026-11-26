/**
 * Generates dist/index.js + index.d.ts (3D and flat paths per icon, picked by the variant prop): one React component per icon in @betaversion/icons.
 * Plain ESM with createElement (no JSX, no build step for consumers); every icon is a
 * pure top-level export so bundlers drop the ones an app doesn't import.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { icons, iconLayers, type Icon, type IconVariant } from '@betaversion/icons';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
// Layer colour → 0 primary, 1 secondary, else the literal colour.
const code = (c: string) => (c === 'primary' ? 0 : c === 'secondary' ? 1 : c);
const layers = (i: Icon, variant: IconVariant) => JSON.stringify(iconLayers(i, variant).map((l) => [code(l.colour), l.opacity, l.d]));

const js = [
  `import { createContext, createElement as h, useContext } from 'react';

const Defaults = createContext({});

/** Default size and colours for every icon below it. Props on an icon still win. */
export function IconProvider({ primary, secondary, size, variant, children }) {
  return h(Defaults.Provider, { value: { primary, secondary, size, variant } }, children);
}

function icon(name, solid, flat) {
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
`,
  ...icons.map(
    (i) => `/** ${i.name} (${i.id}) */\nexport const ${i.component} = /* @__PURE__ */ icon('${i.component}', ${layers(i, '3d')}, ${i.flat ? layers(i, 'flat') : 'null'});`,
  ),
];

const dts = [
  `import type { FC, ReactNode, SVGProps } from 'react';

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
`,
  ...icons.map((i) => `/** ${i.name} (${i.id}) */\nexport declare const ${i.component}: IconComponent;`),
];

mkdirSync(DIST, { recursive: true });
writeFileSync(`${DIST}index.js`, js.join('\n') + '\n');
writeFileSync(`${DIST}index.d.ts`, dts.join('\n') + '\n');
console.log(`✔ @betaversion/icons-react: ${icons.length} components`);

/**
 * Generates @betaversion/icons-react-native from @betaversion/icons:
 *   dist/runtime.js       IconProvider + the component factory (shared: one React context)
 *   dist/icons/<Name>.js  one file per icon, so `import X from '@betaversion/icons-react-native/<Name>'` loads only that icon
 *                         (matters where unused exports aren't dropped: Metro, dev servers)
 *   dist/index.js         re-exports everything, for `import { X } from '@betaversion/icons-react-native'`
 * plus .d.ts for each. Plain ESM with createElement (no JSX, no build step for consumers);
 * 3D and flat paths per icon, picked by the variant prop.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { icons, iconLayers, type Icon, type IconVariant } from '@betaversion/icons';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const code = (c: string) => (c === 'primary' ? 0 : c === 'secondary' ? 1 : c);
const layers = (i: Icon, variant: IconVariant) => JSON.stringify(iconLayers(i, variant).map((l) => [code(l.colour), l.opacity, l.d]));

const RUNTIME_JS = `import { createContext, createElement as h, useContext } from 'react';
import Svg, { Path } from 'react-native-svg';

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
    const p = primary ?? d.primary ?? '#2E6DFF';
    const s = secondary ?? d.secondary ?? '#FF8A00';
    const px = size ?? d.size ?? 24;
    return h(
      Svg,
      { viewBox: '0 0 100 100', width: px, height: px, accessible: !!title, accessibilityLabel: title, accessibilityRole: title ? 'image' : undefined, ...props },
      layers.map(([c, o, path], i) => h(Path, { key: i, fill: c === 0 ? p : c === 1 ? s : c, fillOpacity: o === 1 ? undefined : o, fillRule: 'evenodd', d: path })),
    );
  }
  Icon.displayName = name;
  return Icon;
}
`;

const RUNTIME_DTS = `import type { FC, ReactNode } from 'react';
import type { SvgProps } from 'react-native-svg';

export interface IconProps extends Omit<SvgProps, 'children'> {
  /** Width and height (default 24, or the IconProvider's). */
  size?: number | string;
  /** Brand colour 1 (default #2E6DFF, or the IconProvider's). */
  primary?: string;
  /** Brand colour 2 (default #FF8A00, or the IconProvider's). */
  secondary?: string;
  /** '3d' (default) or 'flat': the flat version traced from the same render. */
  variant?: IconVariant;
  /** Accessible label. Without it the icon is decorative. */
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
console.log(`✔ @betaversion/icons-react-native: ${icons.length} components (+ one entry per icon)`);

/**
 * Generates dist/index.js + index.d.ts (3D and flat paths per icon, picked by the variant prop): one react-native-svg component per icon in
 * @betaversion/icons. React Native has no CSS variables, so colours come from props, the
 * IconProvider, or the library defaults.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { icons, iconLayers, type Icon, type IconVariant } from '@betaversion/icons';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const code = (c: string) => (c === 'primary' ? 0 : c === 'secondary' ? 1 : c);
const layers = (i: Icon, variant: IconVariant) => JSON.stringify(iconLayers(i, variant).map((l) => [code(l.colour), l.opacity, l.d]));

const js = [
  `import { createContext, createElement as h, useContext } from 'react';
import Svg, { Path } from 'react-native-svg';

const Defaults = createContext({});

/** Default size and colours for every icon below it. Props on an icon still win. */
export function IconProvider({ primary, secondary, size, variant, children }) {
  return h(Defaults.Provider, { value: { primary, secondary, size, variant } }, children);
}

function icon(name, solid, flat) {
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
`,
  ...icons.map(
    (i) => `/** ${i.name} (${i.id}) */\nexport const ${i.component} = /* @__PURE__ */ icon('${i.component}', ${layers(i, '3d')}, ${i.flat ? layers(i, 'flat') : 'null'});`,
  ),
];

const dts = [
  `import type { FC, ReactNode } from 'react';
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
`,
  ...icons.map((i) => `/** ${i.name} (${i.id}) */\nexport declare const ${i.component}: IconComponent;`),
];

mkdirSync(DIST, { recursive: true });
writeFileSync(`${DIST}index.js`, js.join('\n') + '\n');
writeFileSync(`${DIST}index.d.ts`, dts.join('\n') + '\n');
console.log(`✔ @betaversion/icons-react-native: ${icons.length} components`);

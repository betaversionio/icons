import type { CSSProperties } from 'react';
import type { IconVariant } from '@betaversion/icons';

export const PALETTES = [
  { name: 'Ocean', primary: '#2E6DFF', secondary: '#FF8A00' },
  { name: 'Grape', primary: '#7C3AED', secondary: '#10B981' },
  { name: 'Rose', primary: '#E11D48', secondary: '#F59E0B' },
  { name: 'Forest', primary: '#166534', secondary: '#84CC16' },
  { name: 'Slate', primary: '#334155', secondary: '#38BDF8' },
  { name: 'Berry', primary: '#BE185D', secondary: '#FB7185' },
  { name: 'Mono', primary: '#18181B', secondary: '#A1A1AA' },
  { name: 'Sunset', primary: '#EA580C', secondary: '#FACC15' },
] as const;

export const ANIMATIONS = ['none', 'float', 'pop', 'wiggle'] as const;
export type Animation = (typeof ANIMATIONS)[number];

/** What icons are previewed on, so you can check them on light and dark pages. */
export const BACKDROPS = {
  page: { label: 'Page', className: 'bg-background' },
  light: { label: 'Light', className: 'bg-white' },
  dark: { label: 'Dark', className: 'bg-zinc-950' },
  tint: { label: 'Tint', className: 'bg-[color-mix(in_oklab,var(--icon-primary)_12%,white)]' },
} as const;
export type Backdrop = keyof typeof BACKDROPS;

export const VARIANTS: { value: IconVariant; label: string }[] = [
  { value: '3d', label: '3D' },
  { value: 'flat', label: 'Flat' },
];

export interface Look {
  variant: IconVariant;
  primary: string;
  secondary: string;
  animation: Animation;
  backdrop: Backdrop;
  size: number; // grid cell size in px
}

export const DEFAULT_LOOK: Look = {
  variant: '3d',
  primary: PALETTES[0].primary,
  secondary: PALETTES[0].secondary,
  animation: 'none',
  backdrop: 'page',
  size: 104,
};

export const iconColours = (look: Pick<Look, 'primary' | 'secondary'>) =>
  ({ '--icon-primary': look.primary, '--icon-secondary': look.secondary }) as CSSProperties;

export const animClass = (a: Animation) => (a === 'none' ? '' : `anim-${a}`);

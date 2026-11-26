/**
 * Icon styles: the prompt the model gets (SUBJECT is replaced by the icon's
 * subject) and the tracer that turns its render into a two-colour SVG.
 * The prompt pins the inks the tracer looks for, so change both together.
 */
export interface Style {
  prompt: string;
  tracer: string;
}

export const STYLES = {
  '3d': {
    prompt:
      // Pushes the model towards hard-edged flat faces: soft gradients and
      // two-tone blends trace as ragged bands (trace_3d.py can only smooth them).
      '3D isometric icon of SUBJECT, simple smooth geometric shapes with crisp flat-shaded faces, every face filled with one solid flat color, hard sharp edges between faces, matte surfaces, colored only in bright orange and royal blue, each separate object entirely orange or entirely blue and never blended, top faces light, left faces medium, right faces dark, small soft grey shadow underneath, pure white background, no outlines, no text, no gradients, no glossy highlights, no texture, minimal, centered with empty space around it',
    tracer: 'trace_3d.py',
  },
  flat: {
    prompt:
      'flat illustration icon of SUBJECT, bold black outlines, main shapes filled bright orange, secondary shapes filled pale peach, sitting on a soft light grey round blob background, pure white canvas, no text, no gradients, no shadows, clean vector style',
    tracer: 'trace_flat.py',
  },
} satisfies Record<string, Style>;

export type StyleName = keyof typeof STYLES;
export const STYLE_NAMES = Object.keys(STYLES) as StyleName[];

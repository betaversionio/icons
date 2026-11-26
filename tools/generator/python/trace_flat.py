# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow", "numpy", "potracer"]
# ///
"""Trace a multi-tone render into a layered, two-colour SVG icon.

usage: uv run trace_flat.py <render.png> <out.svg>

The render uses four inks on white: black outlines, bright orange fills, pale
peach shading and a light grey backdrop blob. We classify every pixel into one
of those tones and trace each tone as a path (potracer, a Python port of
potrace). Painted bottom to top, each layer also covers the layers above it,
so no hairline gaps open between tones:
  backdrop  grey   -> brand primary,   low opacity
  shade     peach  -> brand secondary, half opacity
  fill      orange -> brand secondary
  line      black  -> brand primary
Paths use --icon-primary / --icon-secondary (default colours as fallbacks),
which the page using the icon sets to its own two colours.
"""
import sys

import numpy as np
import potrace
from PIL import Image, ImageFilter

SIZE = 256  # trace resolution
VIEW = 100  # viewBox size
MARGIN = 0.06
PRIMARY = "var(--icon-primary, #2E6DFF)"
SECONDARY = "var(--icon-secondary, #FF8A00)"
# (name, fill, opacity), bottom to top
LAYERS = [
    ("backdrop", PRIMARY, 0.12),
    ("shade", SECONDARY, 0.45),
    ("fill", SECONDARY, 1.0),
    ("line", PRIMARY, 1.0),
]


def classify(path: str) -> dict[str, np.ndarray]:
    img = Image.open(path).convert("RGB").filter(ImageFilter.MedianFilter(3))
    hsv = np.asarray(img.convert("HSV")).astype(np.float32) / 255
    h, s, v = hsv[..., 0] * 360, hsv[..., 1], hsv[..., 2]
    orangey = (h >= 5) & (h <= 50)
    line = v < 0.38
    fill = ~line & orangey & (s >= 0.5) & (v >= 0.5)
    shade = ~line & ~fill & orangey & (s >= 0.12) & (v >= 0.7)
    # The backdrop blob is a very light grey, barely darker than the white canvas.
    backdrop = ~line & ~fill & ~shade & (v < 0.975) & (s < 0.12)
    return {"backdrop": backdrop, "shade": shade, "fill": fill, "line": line}


def square(mask: np.ndarray, box: tuple[int, int, int]) -> np.ndarray:
    """The mask cropped to the shared square around the icon, scaled to SIZE."""
    cx, cy, half = box
    canvas = Image.new("L", (2 * half, 2 * half), 0)
    canvas.paste(Image.fromarray(mask.astype(np.uint8) * 255), (half - cx, half - cy))
    return np.asarray(canvas.resize((SIZE, SIZE), Image.LANCZOS)) >= 128


def fmt(x: float) -> str:
    s = f"{x * VIEW / SIZE:.1f}"
    return s[:-2] if s.endswith(".0") else s


def trace(mask: np.ndarray) -> str:
    if mask.sum() < 40:
        return ""
    # potracer fills the False pixels, so hand it the background as True.
    curves = potrace.Bitmap(~mask).trace(turdsize=16, alphamax=1.0, opticurve=True, opttolerance=0.3)
    parts = []
    for curve in curves:
        parts.append(f"M{fmt(curve.start_point.x)} {fmt(curve.start_point.y)}")
        for seg in curve.segments:
            if seg.is_corner:
                parts.append(f"L{fmt(seg.c.x)} {fmt(seg.c.y)}L{fmt(seg.end_point.x)} {fmt(seg.end_point.y)}")
            else:
                parts.append(
                    f"C{fmt(seg.c1.x)} {fmt(seg.c1.y)} {fmt(seg.c2.x)} {fmt(seg.c2.y)} {fmt(seg.end_point.x)} {fmt(seg.end_point.y)}"
                )
        parts.append("Z")
    return "".join(parts)


def main() -> None:
    src, out = sys.argv[1], sys.argv[2]
    tones = classify(src)
    ink = np.logical_or.reduce(list(tones.values()))
    ys, xs = np.nonzero(ink)
    if len(xs) == 0:
        raise SystemExit(f"{src}: nothing to trace")
    side = max(xs.max() - xs.min(), ys.max() - ys.min())
    box = ((xs.min() + xs.max()) // 2, (ys.min() + ys.max()) // 2, side // 2 + int(side * MARGIN))

    paths, shares = [], []
    names = [name for name, _, _ in LAYERS]
    for i, (name, fill, opacity) in enumerate(LAYERS):
        # Each layer also covers everything painted above it: no gaps between tones.
        mask = np.logical_or.reduce([tones[n] for n in names[i:]])
        d = trace(square(mask, box))
        if not d:
            continue
        op = "" if opacity == 1 else f' fill-opacity="{opacity}"'
        paths.append(f'<path fill="{fill}"{op} fill-rule="evenodd" d="{d}"/>')
        shares.append(f"{name} {tones[name].sum() / ink.sum():.0%}")

    # id="i" lets the app draw it with <use href="....svg#i">, which passes the
    # --icon-primary/--icon-secondary variables through.
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {VIEW} {VIEW}"><g id="i">{"".join(paths)}</g></svg>\n'
    with open(out, "w") as f:
        f.write(svg)
    print(f"  {out.rsplit('/', 1)[-1]}: {len(svg) // 1024 + 1} KB ({', '.join(shares)})")


if __name__ == "__main__":
    main()

# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow", "numpy", "potracer", "scipy"]
# ///
"""Trace an isometric 3D render into a layered SVG whose colours come from two CSS variables.

usage: uv run trace_3d.py <render.png> <out.svg>

The render is shaded orange and blue parts with a soft grey shadow on white.
Brand colours can't be shaded by the browser, so the render is rebuilt as
stacked layers over the two colours, bottom to top:
  shadow  brand primary, a few faint steps fading out from the object
  base    brand secondary under the whole object
  mix     brand primary in steps up to 100%: solid over the blue parts,
          partial where the render blends orange into blue (middle colours)
  light   white in steps up to LIGHT_MAX: lit areas
  dark    black in steps up to DARK_MAX: shaded areas
How many steps each group gets depends on the render (STEP sets the
resolution), so a sphere gets a smooth ramp of light and dark while a flat box
face gets one layer. Each step covers every pixel that needs at least that
much, and its opacity is set so the stack adds up to the right amount: no
seams between steps, no gaps.

Shading comes from the render's brightness, cleaned up per face because the
model paints grain and noisy gradients:
  1. faces = areas of one colour between sharp shading edges;
  2. a flat face (brightness fits a plane) gets that plane: a clean linear
     gradient; a curved face (sphere, cloud) gets a heavily smoothed tone;
  3. each colour's main tone (its biggest face) is the plain brand colour,
     lighter and darker areas get white / black in proportion.
"""
import sys

import numpy as np
import potrace
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

SIZE = 256
VIEW = 100
MARGIN = 0.06
PRIMARY = "var(--icon-primary, #2E6DFF)"
SECONDARY = "var(--icon-secondary, #FF8A00)"
EDGE = 0.10  # brightness slope that counts as an edge between two faces
FLAT = 0.035  # a face whose brightness fits a plane this well is flat
STEP = 0.06  # opacity between shade steps: smaller is smoother but bigger files
MIX_STEP = 0.125  # steps of primary over secondary where the render blends them
DEAD = 0.02  # tone difference that still counts as the main tone
LIGHT_GAIN, LIGHT_MAX = 2.0, 0.6  # white opacity per unit of tone above the main tone
DARK_GAIN, DARK_MAX = 1.6, 0.5  # black opacity per unit of tone below it
SHADOW_MAX, SHADOW_STEP = 0.2, 0.04


def faces(part: np.ndarray, edges: np.ndarray, min_px: int) -> np.ndarray:
    """Label the faces of a part: connected areas between sharp shading edges.
    Edge pixels and crumbs join the nearest face."""
    lab, n = ndi.label(part & ~edges)
    if n == 0:
        return part.astype(int)
    sizes = ndi.sum(part, lab, index=np.arange(1, n + 1))
    keep = np.r_[False, sizes >= min_px]
    lab = np.where(keep[lab], lab, 0)
    if not lab.any():
        return part.astype(int)
    idx = ndi.distance_transform_edt(lab == 0, return_distances=False, return_indices=True)
    return lab[idx[0], idx[1]] * part


def face_tones(part: np.ndarray, tone: np.ndarray, lab: np.ndarray) -> np.ndarray:
    """Tone per pixel: flat faces get a fitted plane, curved faces a smoothed tone."""
    # Smoothed within the part only, so neighbouring parts don't bleed in.
    out = smooth_within(tone, part, 6)
    for k in np.unique(lab[part]):
        m = lab == k
        y, x = np.nonzero(m)
        t = tone[m]
        a = np.c_[x, y, np.ones_like(x)].astype(np.float64)
        coef, *_ = np.linalg.lstsq(a, t, rcond=None)
        fit = a @ coef
        if (t - fit).std() < FLAT or t.std() < 0.04:
            out[m] = fit  # a flat face: keep its lighting gradient, drop the noise
    return out


def tidy(mask: np.ndarray, min_px: int) -> np.ndarray:
    """Drop slivers and islands smaller than min_px."""
    mask = ndi.binary_opening(mask)
    lab, n = ndi.label(mask)
    if n:
        sizes = ndi.sum(mask, lab, index=np.arange(1, n + 1))
        mask = np.isin(lab, 1 + np.nonzero(sizes >= min_px)[0])
    return mask


def smooth_within(values: np.ndarray, mask: np.ndarray, sigma: float) -> np.ndarray:
    """Gaussian blur of values over mask only (normalised convolution)."""
    weight = ndi.gaussian_filter(mask.astype(np.float32), sigma)
    return ndi.gaussian_filter(np.where(mask, values, 0), sigma) / np.maximum(weight, 1e-6)


Layer = tuple[np.ndarray, float]  # (mask, opacity)


def steps(amount: np.ndarray, step: float, top: float, min_px: int, clean: bool) -> list[Layer]:
    """Stacked layers for a per-pixel amount (0..top): each layer covers the
    pixels needing at least its level, with the opacity that makes the stack
    add up to that level. Levels with (nearly) the same pixels share a layer,
    so a flat face is one path however strong its shade is."""
    found: list[tuple[np.ndarray, float]] = []  # (mask, level), widest first
    for level in np.arange(step, top + step / 2, step):
        mask = amount >= level - step / 2
        if clean:
            mask = tidy(mask, min_px)
        if mask.sum() < min_px:
            continue
        level = min(float(level), 1.0)
        if found and (found[-1][0] ^ mask).sum() < min_px:
            found[-1] = (found[-1][0], level)
        else:
            found.append((mask, level))
    layers: list[Layer] = []
    below = 0.0
    for mask, level in found:
        layers.append((mask, 1 - (1 - level) / (1 - below)))
        below = level
    return layers


def classify(path: str) -> dict[str, list[Layer]]:
    img = Image.open(path).convert("RGB")
    hsv = np.asarray(img.filter(ImageFilter.MedianFilter(3)).convert("HSV")).astype(np.float32) / 255
    h, s, v = hsv[..., 0] * 360, hsv[..., 1], hsv[..., 2]
    # Shading is judged on a smoothed copy: some renders have a grainy texture.
    smooth = np.asarray(img.filter(ImageFilter.MedianFilter(7)).convert("HSV")).astype(np.float32) / 255
    ss, sv = smooth[..., 1], smooth[..., 2]
    colourful = s >= 0.14
    orange = colourful & (h >= 8) & (h <= 60)
    # Deep blues drift towards purple in the renders' shaded faces.
    blue = colourful & (h >= 170) & (h <= 295)
    neutral_dark = ~colourful & (v < 0.72)  # dark greys belong with the primary parts
    # Any other colourful pixel is part of the object too: usually where
    # orange blends into blue, which passes through odd hues.
    obj = ndi.binary_opening(ndi.binary_closing(colourful | neutral_dark, iterations=2))
    shadow = ~obj & ~colourful & (v < 0.975)
    min_px = max(int(obj.sum() * 0.004), 30)

    # How much primary each pixel is: 0 orange, 1 blue; blends in between,
    # filled in from the nearest known colours.
    known = (orange | blue | neutral_dark) & obj
    mix = np.where(blue | neutral_dark, 1.0, 0.0)
    mix = np.where(known, mix, smooth_within(mix, known, 10))
    # Only real blend zones stay in between; stray pixels (anti-aliased rims,
    # highlights) snap to whichever colour is nearer.
    blend = ndi.binary_dilation(tidy(obj & ~known, min_px), iterations=3)
    mix = np.where(blend, mix, np.round(mix))
    mix = np.clip(mix, 0, 1) * obj

    # Brightness that rises for pale tints and falls for deep shades.
    tone = sv - 0.45 * ss
    blurred = ndi.gaussian_filter(tone, 1.2)
    edges = np.hypot(ndi.sobel(blurred, 0), ndi.sobel(blurred, 1)) > EDGE
    shade = np.zeros(tone.shape)  # tone relative to the colour's main tone
    primary = mix >= 0.5
    for part in (obj & ~primary, obj & primary):
        if part.sum() < 50:
            continue
        t = face_tones(part, tone, faces(part, edges, min_px))
        hist, bins = np.histogram(t[part], bins=40)
        top = ndi.uniform_filter1d(hist.astype(float), 3).argmax()
        shade[part] = t[part] - (bins[top] + bins[top + 1]) / 2
    light = np.clip((shade - DEAD) * LIGHT_GAIN, 0, LIGHT_MAX) * obj
    dark = np.clip((-shade - DEAD) * DARK_GAIN, 0, DARK_MAX) * obj
    # Shadow: darker grey = denser, fading out at its edges.
    fade = np.clip((0.975 - sv) / 0.12, 0, 1) * SHADOW_MAX * shadow

    return {
        "shadow": steps(smooth_within(fade, shadow, 2) * shadow, SHADOW_STEP, SHADOW_MAX, 40, False),
        "base": [(obj, 1.0)],
        "mix": steps(mix, MIX_STEP, 1.0, 40, False),
        "light": steps(light, STEP, LIGHT_MAX, min_px, True),
        "dark": steps(dark, STEP, DARK_MAX, min_px, True),
    }


def square(mask: np.ndarray, box: tuple[int, int, int]) -> np.ndarray:
    cx, cy, half = box
    canvas = Image.new("L", (2 * half, 2 * half), 0)
    canvas.paste(Image.fromarray(mask.astype(np.uint8) * 255), (half - cx, half - cy))
    return np.asarray(canvas.resize((SIZE, SIZE), Image.LANCZOS)) >= 128


def fmt(x: float) -> str:
    s = f"{x * VIEW / SIZE:.1f}"
    return s[:-2] if s.endswith(".0") else s


def trace(mask: np.ndarray, turdsize: int = 16) -> str:
    if mask.sum() < 40:
        return ""
    # potracer fills the False pixels, so hand it the background as True.
    curves = potrace.Bitmap(~mask).trace(turdsize=turdsize, alphamax=1.0, opticurve=True, opttolerance=0.3)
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


FILLS = {"shadow": PRIMARY, "base": SECONDARY, "mix": PRIMARY, "light": "#fff", "dark": "#000"}


def main() -> None:
    src, out = sys.argv[1], sys.argv[2]
    groups = classify(src)
    obj = groups["base"][0][0]
    everything = obj | (groups["shadow"][0][0] if groups["shadow"] else False)
    ys, xs = np.nonzero(everything)
    if len(xs) == 0:
        raise SystemExit(f"{src}: nothing to trace")
    side = max(xs.max() - xs.min(), ys.max() - ys.min())
    box = ((xs.min() + xs.max()) // 2, (ys.min() + ys.max()) // 2, side // 2 + int(side * MARGIN))

    paths, counts = [], []
    for name, layers in groups.items():  # bottom to top
        drawn = 0
        for mask, opacity in layers:
            # Light / dark steps drop specks under ~1% of the icon; solid parts keep detail.
            d = trace(square(mask, box), turdsize=60 if name in ("light", "dark") else 16)
            if not d:
                continue
            op = "" if opacity >= 0.995 else f' fill-opacity="{f"{opacity:.2f}".lstrip("0")}"'
            paths.append(f'<path fill="{FILLS[name]}"{op} fill-rule="evenodd" d="{d}"/>')
            drawn += 1
        if drawn and name != "base":
            counts.append(f"{name} {drawn}")

    # id="i": pages can draw it with <use href="….svg#i"> so the colour variables pass through.
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {VIEW} {VIEW}"><g id="i">{"".join(paths)}</g></svg>\n'
    with open(out, "w") as f:
        f.write(svg)
    print(f"  {out.rsplit('/', 1)[-1]}: {len(svg) // 1024 + 1} KB, {len(paths)} layers ({', '.join(counts)})")


if __name__ == "__main__":
    main()

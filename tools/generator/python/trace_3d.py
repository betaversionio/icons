# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow", "numpy", "potracer", "scipy"]
# ///
"""Trace an isometric 3D render into a layered SVG whose colours come from two CSS variables.

usage: uv run trace_3d.py <render.png> <out.svg> [--flat <out.flat.svg>]

The render is flat-shaded faces in shades of orange and blue with a soft grey
shadow on white. Brand colours can't be shaded by the browser, so the shading
is rebuilt as solid overlays on top of them:
  shadow   grey pixels                 -> brand primary, faint
  base     every object pixel          -> brand secondary (orange parts)
  primary  blue / neutral pixels       -> brand primary   (blue parts)
  light    the lit faces of each hue   -> white overlay
  dark     the shaded faces            -> black overlay
Solid, distinct tones per face are what make it read as 3D. The model paints
grain and soft gradients, which make a per-pixel light / mid / dark split
ragged, so tones are worked out per face:
  1. faces = areas of one hue between sharp shading edges;
  2. a flat face (brightness fits a plane) gets one tone: its mean;
  3. a curved face (sphere, cloud) keeps a heavily smoothed tone, so its
     light / dark bands have smooth contours;
  4. each hue's main tone (its biggest face) is the plain brand colour; only
     faces more than DELTA lighter / darker get the light / dark layer.

--flat also writes the flat version of the same icon from the same render
("flat two-tone"): solid base + primary fills, and the shaded faces as one
flat darker tone so the shape still reads (a box keeps its dark side). No
highlights, shadow or lines. Same crop as the 3D icon.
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
# (layer, fill, opacity), bottom to top
LAYERS = [
    ("shadow", PRIMARY, 0.14),
    ("base", SECONDARY, 1.0),
    ("primary", PRIMARY, 1.0),
    ("light", "#fff", 0.38),
    ("dark", "#000", 0.24),
]
EDGE = 0.10  # brightness slope that counts as an edge between two faces
FLAT = 0.035  # a face whose brightness fits a plane this well is flat
DELTA = 0.055  # how far from the main tone a face must be to get the light / dark layer
# Flat version (two-tone), bottom to top. The shade darkens whatever is under it, so it works in any palette.
FLAT_LAYERS = [
    ("base", SECONDARY, 1.0),
    ("primary", PRIMARY, 1.0),
    ("dark", "#000", 0.18),
]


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
    """Tone per pixel: flat faces get their mean, curved faces a smoothed tone."""
    # Smoothed within the part only, so neighbouring parts don't bleed in.
    out = smooth_within(tone, part, 6)
    for k in np.unique(lab[part]):
        m = lab == k
        y, x = np.nonzero(m)
        t = tone[m]
        a = np.c_[x, y, np.ones_like(x)].astype(np.float64)
        coef, *_ = np.linalg.lstsq(a, t, rcond=None)
        if (t - a @ coef).std() < FLAT or t.std() < 0.04:
            out[m] = t.mean()  # a flat face: one solid tone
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


def classify(path: str) -> dict[str, np.ndarray]:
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
    known = orange | blue | neutral_dark
    # Where the model blends orange into blue the pixels match neither hue;
    # they're still object (any colourful pixel is), and go to the nearer hue.
    # Otherwise they'd drop out and leave a white slit between the two parts.
    obj = ndi.binary_opening(ndi.binary_closing(known | colourful, iterations=2))
    shadow = ~obj & ~colourful & (v < 0.975)
    nearest = ndi.distance_transform_edt(~known, return_distances=False, return_indices=True)
    primary = (blue | neutral_dark)[nearest[0], nearest[1]] & obj

    # Brightness that rises for pale tints and falls for deep shades.
    tone = sv - 0.45 * ss
    blurred = ndi.gaussian_filter(tone, 1.2)
    edges = np.hypot(ndi.sobel(blurred, 0), ndi.sobel(blurred, 1)) > EDGE
    min_px = max(int(obj.sum() * 0.004), 30)

    light = np.zeros_like(obj)
    dark = np.zeros_like(obj)
    for part in (obj & ~primary, primary):
        if part.sum() < 50:
            continue
        vals = face_tones(part, tone, faces(part, edges, min_px))[part]
        # The main tone (the most common one: the biggest face) is the plain
        # brand colour; only faces clearly lighter / darker get an overlay.
        hist, bins = np.histogram(vals, bins=40)
        top = ndi.uniform_filter1d(hist.astype(float), 3).argmax()
        main = (bins[top] + bins[top + 1]) / 2
        light[part] = vals > main + DELTA
        dark[part] = vals < main - DELTA
    return {
        "shadow": shadow & ~obj,
        "base": obj,
        "primary": primary,
        "light": tidy(light, min_px) & obj,
        "dark": tidy(dark, min_px) & obj,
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


def write_svg(out: str, layers: dict[str, np.ndarray], spec: list, box: tuple[int, int, int]) -> str:
    """Trace each layer in spec (bottom to top) into one SVG file; returns its size."""
    paths = []
    for name, fill, opacity in spec:
        # Overlays drop specks smaller than ~1% of the icon; solid parts keep detail.
        d = trace(square(layers[name], box), turdsize=60 if name in ("light", "dark") else 16)
        if not d:
            continue
        op = "" if opacity == 1 else f' fill-opacity="{opacity}"'
        paths.append(f'<path fill="{fill}"{op} fill-rule="evenodd" d="{d}"/>')
    # id="i": pages can draw it with <use href="….svg#i"> so the colour variables pass through.
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {VIEW} {VIEW}"><g id="i">{"".join(paths)}</g></svg>\n'
    with open(out, "w") as f:
        f.write(svg)
    return f"{len(svg) // 1024 + 1} KB"


def main() -> None:
    args = sys.argv[1:]
    flat_out = None
    if "--flat" in args:
        i = args.index("--flat")
        flat_out = args[i + 1]
        del args[i : i + 2]
    src, out = args
    layers = classify(src)
    everything = layers["base"] | layers["shadow"]
    ys, xs = np.nonzero(everything)
    if len(xs) == 0:
        raise SystemExit(f"{src}: nothing to trace")
    side = max(xs.max() - xs.min(), ys.max() - ys.min())
    box = ((xs.min() + xs.max()) // 2, (ys.min() + ys.max()) // 2, side // 2 + int(side * MARGIN))

    total = max(layers["base"].sum(), 1)
    shares = ", ".join(f"{n} {layers[n].sum() / total:.0%}" for n in ("primary", "light", "dark") if layers[n].any())
    size = write_svg(out, layers, LAYERS, box)
    note = ""
    if flat_out:
        note = f" + flat {write_svg(flat_out, layers, FLAT_LAYERS, box)}"
    print(f"  {out.rsplit('/', 1)[-1]}: {size}{note} ({shares})")


if __name__ == "__main__":
    main()

# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow", "resvg-py"]
# ///
"""Builds the site's favicons and share image into apps/web/public/.

usage (after `pnpm --filter @betaversion/icons build`):
    uv run apps/web/scripts/site-assets.py

- icon.svg, favicon.ico, favicon-16x16/32x32.png, icon-192/512.png: the BetaIcons
  mark in black on a white rounded square, readable on light and dark browser tabs.
- apple-icon.png: same mark, full white square (iOS rounds the corners itself).
- og.png (1200×630): logo, title and a grid of real icons, for link previews.
"""
import io
import json
import re
from pathlib import Path

import resvg_py
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
PUBLIC = ROOT / "apps/web/public"
LOGO = ROOT / "apps/web/components/logo.tsx"  # the mark's paths (same as betaversion.io)
MANIFEST = ROOT / "packages/library/dist/manifest.json"

# The mark: three paths in a 1224×1224 box, positioned with transforms.
PATHS = re.findall(r'd="([^"]+)"[^/]*?transform="([^"]+)"', LOGO.read_text(), re.S)
assert len(PATHS) == 3, "logo.tsx changed shape"
MARK = "".join(f'<path d="{d}" transform="{t}"/>' for d, t in PATHS)
# Visual bounds of the mark inside its 1224 box (measured once from a render).
MX0, MY0, MX1, MY1 = 216, 267, 1008, 955


def mark_svg(size: int, pad: float, radius: float, fg: str = "#0a0a0a", bg: str = "#ffffff") -> str:
    """The mark centred on a square of `size` with `pad` (share of size) around it."""
    span = max(MX1 - MX0, MY1 - MY0)
    scale = size * (1 - 2 * pad) / span
    tx = size / 2 - scale * (MX0 + MX1) / 2
    ty = size / 2 - scale * (MY0 + MY1) / 2
    r = size * radius
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">'
        f'<rect width="{size}" height="{size}" rx="{r:.1f}" fill="{bg}"/>'
        f'<g fill="{fg}" transform="translate({tx:.2f} {ty:.2f}) scale({scale:.5f})">{MARK}</g></svg>'
    )


def png(svg: str, size: int) -> Image.Image:
    return Image.open(io.BytesIO(bytes(resvg_py.svg_to_bytes(svg_string=svg, width=size, height=size)))).convert("RGBA")


def favicons() -> None:
    # Small sizes get less padding so the mark stays legible at 16 px.
    (PUBLIC / "icon.svg").write_text(mark_svg(64, 0.18, 0.22) + "\n")
    for name, size, pad in (("favicon-16x16.png", 16, 0.12), ("favicon-32x32.png", 32, 0.15), ("icon-192.png", 192, 0.2), ("icon-512.png", 512, 0.2)):
        png(mark_svg(size, pad, 0.22), size).save(PUBLIC / name)
    sizes = [16, 32, 48]
    imgs = [png(mark_svg(s, 0.12 if s == 16 else 0.15, 0.22), s) for s in sizes]
    imgs[-1].save(PUBLIC / "favicon.ico", sizes=[(s, s) for s in sizes], append_images=imgs[:-1])
    png(mark_svg(180, 0.2, 0), 180).convert("RGB").save(PUBLIC / "apple-icon.png")


def og_image() -> None:
    manifest = json.loads(MANIFEST.read_text())
    icons = {i["id"]: i for i in manifest["icons"]}
    count, sets = len(manifest["icons"]), len(manifest["sets"])
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), "#ffffff")
    draw = ImageDraw.Draw(img)

    def font(size: int, bold: bool) -> ImageFont.FreeTypeFont:
        # Helvetica Neue: index 1 is bold, 0 regular.
        return ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", size, index=1 if bold else 0)

    # Left: logo, name, pitch, URL.
    img.paste(png(mark_svg(88, 0.14, 0.24, fg="#ffffff", bg="#0a0a0a"), 88), (80, 110), png(mark_svg(88, 0.14, 0.24, fg="#ffffff", bg="#0a0a0a"), 88))
    draw.text((80, 230), "BetaIcons", font=font(84, True), fill="#0a0a0a")
    draw.text((80, 335), f"{count} recolourable 3D", font=font(38, False), fill="#3f3f46")
    draw.text((80, 382), "and flat icons. Any colours.", font=font(38, False), fill="#3f3f46")
    draw.text((80, 470), "SVG  ·  React  ·  React Native  ·  free, MIT", font=font(26, False), fill="#71717a")
    draw.text((80, 520), f"{sets} categories  ·  betaversionio.github.io/icons", font=font(26, False), fill="#71717a")

    # Right: a 3×3 grid of icons, each in its own palette.
    picks = ["developer/deploy", "ai/robot", "payments/wallet", "essentials/settings", "community/badge", "devices/laptop", "media/microphone", "subjects/science", "states/all-done"]
    palettes = [("#2E6DFF", "#FF8A00"), ("#7C3AED", "#10B981"), ("#E11D48", "#F59E0B")]
    cell, x0, y0 = 160, 690, 75
    for i, iid in enumerate(picks):
        p, s = palettes[i % 3]
        svg = icons[iid]["svg"].replace("var(--icon-primary, #2E6DFF)", p).replace("var(--icon-secondary, #FF8A00)", s)
        col, row = i % 3, i // 3
        tile = Image.new("RGBA", (cell - 12, cell - 12), "#f4f4f5")
        ImageDraw.Draw(tile).rounded_rectangle((0, 0, cell - 13, cell - 13), radius=28, fill="#f4f4f5")
        mask = Image.new("L", tile.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, cell - 13, cell - 13), radius=28, fill=255)
        ic = png(svg, 110)
        tile.alpha_composite(ic, ((tile.width - 110) // 2, (tile.height - 110) // 2))
        img.paste(tile, (x0 + col * cell, y0 + row * cell), mask)
    img.save(PUBLIC / "og.png", optimize=True)


if __name__ == "__main__":
    favicons()
    og_image()
    print(f"✔ favicons + og.png in {PUBLIC.relative_to(ROOT)}")

# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow", "resvg-py"]
# ///
"""Contact sheet for reviewing icons: each icon's render, its 3D SVG and its flat SVG,
the SVGs in a second palette (violet/green) so parts that vanish when recoloured show up.

usage: uv run contact_sheet.py <repo root> <out.png> [--drafts] <set|set/key> ...
  library mode: icons in packages/library/svg (render from renders/), 3 per row
  --drafts:     pending drafts in .cache/variants, one row per icon, every seed side by side
"""
import glob
import io
import os
import sys

import resvg_py
from PIL import Image, ImageDraw, ImageFont

PX = 120
PALETTE = ("#7C3AED", "#10B981")


def font(size: int) -> ImageFont.ImageFont:
    for path in ("/System/Library/Fonts/Supplemental/Arial.ttf", "/System/Library/Fonts/Helvetica.ttc"):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def svg_tile(path: str) -> Image.Image:
    text = open(path).read().replace("var(--icon-primary, #2E6DFF)", PALETTE[0]).replace("var(--icon-secondary, #FF8A00)", PALETTE[1])
    im = Image.open(io.BytesIO(bytes(resvg_py.svg_to_bytes(svg_string=text, width=PX, height=PX)))).convert("RGBA")
    bg = Image.new("RGBA", (PX, PX), "white")
    bg.alpha_composite(im)
    return bg.convert("RGB")


def png_tile(path: str) -> Image.Image:
    return Image.open(path).convert("RGB").resize((PX, PX))


def library(root: str, specs: list[str]) -> Image.Image:
    items = []
    for spec in specs:
        s, _, k = spec.partition("/")
        keys = [k] if k else sorted(os.path.basename(f)[:-4] for f in glob.glob(f"{root}/packages/library/svg/{s}/*.svg") if not f.endswith(".flat.svg"))
        items += [(s, k) for k in keys if os.path.exists(f"{root}/packages/library/svg/{s}/{k}.svg")]
    if not items:
        sys.exit("no icons found")
    cell_w, cell_h = 3 * PX + 10, PX + 16
    sheet = Image.new("RGB", (3 * cell_w, ((len(items) + 2) // 3) * cell_h), "white")
    draw, f = ImageDraw.Draw(sheet), font(12)
    for i, (s, k) in enumerate(items):
        x, y = (i % 3) * cell_w, (i // 3) * cell_h
        render = f"{root}/renders/{s}/{k}.png"
        if os.path.exists(render):
            sheet.paste(png_tile(render), (x, y))
        sheet.paste(svg_tile(f"{root}/packages/library/svg/{s}/{k}.svg"), (x + PX, y))
        flat = f"{root}/packages/library/svg/{s}/{k}.flat.svg"
        if os.path.exists(flat):
            sheet.paste(svg_tile(flat), (x + 2 * PX, y))
        draw.text((x + 2, y + PX + 2), f"{s}/{k}", fill="black", font=f)
    return sheet


def drafts(root: str, specs: list[str]) -> Image.Image:
    rows = []
    for spec in specs:
        s, _, k = spec.partition("/")
        for d in sorted(glob.glob(f"{root}/.cache/variants/{s}/{k or '*'}")):
            seeds = sorted({os.path.basename(p).split(".")[0] for p in glob.glob(f"{d}/*.png")}, key=int)
            if seeds:
                rows.append((f"{s}/{os.path.basename(d)}", d, seeds))
    if not rows:
        sys.exit("no drafts found (run pnpm icons gen <set> <key> --variants 3 first)")
    n = max(len(r[2]) for r in rows)
    sheet = Image.new("RGB", (160 + n * (3 * PX + 10), len(rows) * PX), "white")
    draw, f = ImageDraw.Draw(sheet), font(13)
    for i, (name, d, seeds) in enumerate(rows):
        y = i * PX
        draw.text((6, y + 50), name, fill="black", font=f)
        for j, seed in enumerate(seeds):
            x = 160 + j * (3 * PX + 10)
            sheet.paste(png_tile(f"{d}/{seed}.png"), (x, y))
            sheet.paste(svg_tile(f"{d}/{seed}.svg"), (x + PX, y))
            if os.path.exists(f"{d}/{seed}.flat.svg"):
                sheet.paste(svg_tile(f"{d}/{seed}.flat.svg"), (x + 2 * PX, y))
            draw.text((x + 4, y + 4), seed, fill="red", font=f)  # the seed to pick
        draw.line([(0, y + PX - 1), (sheet.width, y + PX - 1)], fill="#ddd")
    return sheet


def main() -> None:
    root, out, *rest = sys.argv[1:]
    mode_drafts = "--drafts" in rest
    specs = [a for a in rest if a != "--drafts"]
    sheet = drafts(root, specs) if mode_drafts else library(root, specs)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sheet.save(out)
    print(out)


if __name__ == "__main__":
    main()

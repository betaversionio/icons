---
name: betaicons-generator
description: Create new BetaIcons in this repo (a new icon, a new category/set, re-rolls of bad icons) with the local image model and tracer, review them, and ship them to the library, packages and website. Also generates normal (non-icon) images — illustrations, hero images, backgrounds — with the same local model via `pnpm icons image`. Use when asked to add, make, generate, re-roll or fix icons or sets here, or to generate an image locally.
---

# BetaIcons generator

Read `CLAUDE.md` first if you haven't: it explains the catalog, the 3D/flat SVG layers and the conventions. This skill is the step-by-step workflow. Needs an Apple Silicon Mac with `mflux` and `uv` (`pnpm icons doctor` checks). Only one render job may run at a time (it uses the GPU); check `ps -eo command | grep render_batch` before starting one.

## A. New icons or a new category

1. **Catalog.** New category: `pnpm icons new <set> --title "Title"`, then edit `catalog/<set>.json`. Existing category: add entries to its `icons` array. Each icon: `{"key": "kebab-case", "subject": "…", "tags": ["…"]}`. Keys and set ids are public and permanent (file names, ids, React component names) — get them right first time. Check the idea isn't already covered: `grep -ri "<word>" catalog/*.json`.
2. **Write subjects** (this decides quality):
   - 1–3 concrete, visible objects: "a frying pan with a fried egg in it", not "cooking". Give the distinguishing detail the model must keep (dots on dice, a cork board under a push pin, an open door on a safe).
   - No colour names (the style prompt fixes the inks). No fine detail (icons are seen at 40–80 px).
   - Anything with paper, screens, signs, tickets, money or labels: end with `, no letters, no numbers, no writing anywhere`.
   - Symbols that are normally letters (translate, RSS, PDF…) must be described as shapes.
3. **Render one draft each**, straight into the library (≈10 s per icon; one model load per run):
   ```bash
   pnpm icons gen <set>          # only icons that have no SVG yet
   pnpm icons gen all            # every set's missing icons in one run
   ```
   For many icons run it in the background and wait for it to finish.
4. **Review by eye** — never ship unreviewed icons:
   ```bash
   pnpm icons sheet <set> [<set>/<key> …]    # → .cache/sheets/<name>.png
   ```
   Open the PNG (Read it). Each icon shows render | 3D SVG | flat SVG, the SVGs in violet/green. Reject an icon if: it doesn't read as the object; a key part vanished in the trace; it shows text/numbers; it's a blob; it's a different object (e.g. a letter "H" instead of a git merge). Expect ~1 in 5 to need a re-roll.
5. **Re-roll the rejects** with 3 drafts each, one command per category (keys space-separated):
   ```bash
   pnpm icons gen <set> <key> <key> --variants 3 --seed 500
   pnpm icons sheet <set> --drafts            # the drafts, seed number in red on each
   pnpm icons pick <set> <key> <seed>         # keep the best draft (copies render + SVGs into place)
   ```
   If all drafts get the object wrong, **reword the subject first**, then re-roll with another seed (`--seed 900`). After ~3 failed rounds, drop the icon: remove it from the catalog and delete `packages/library/svg/<set>/<key>{.svg,.flat.svg}` and `renders/<set>/<key>.png`; tell the user.
6. **Rebuild and refresh everything that shows icons or counts:**
   ```bash
   pnpm turbo build type-check lint                 # library, React + RN packages, site
   node tools/generator/scripts/readme-images.ts    # README demo images + the README category table
   uv run apps/web/scripts/site-assets.py           # og.png share image (shows the icon count) + favicons
   ```
   Check them on the site (`pnpm dev`, port 3005): `?set=<set>`, both 3D and Flat, a second palette.
7. **Commit** `catalog/<set>.json`, `renders/<set>/`, `packages/library/svg/<set>/`, plus README / docs / `apps/web/public` changes. Don't commit other people's unrelated work in progress (check `git status`).

## B. Normal images (not icons)

The same local model draws any image — illustrations for the site, hero images, blog covers, backgrounds:

```bash
pnpm icons image "an isometric illustration of a cozy reading nook with plants, soft light" --size 1024x576
pnpm icons image "<prompt>" --count 4                 # 4 variations (different seeds), pick one
pnpm icons image "<prompt>" --seed 7 --out apps/web/public/hero.png
```

- Output: `.cache/images/<prompt-slug>-<seed>.png` (gitignored) unless `--out`. ~13 s for 768×512; size is rounded to 16 px, 256–2048 (default 1024×1024).
- No icon style is added and nothing is traced — the prompt is used as written. Describe subject, style ("flat vector illustration", "isometric 3D render", "photo"), lighting and background. The model is weak at writing text in images; avoid asking for words.
- Re-run a good result at another size with the same `--seed`.
- To turn an image into a BetaIcon, don't: write a catalog subject and use part A, so it gets the icon style, the two-colour trace and a flat version.

## Pitfalls (all hit before)

- `pnpm icons retrace` and `gen <set> <keys…>` take **one category** followed by its keys; repeat the command per category.
- In zsh, don't pass a list of keys through a variable (`$keys` isn't word-split); write them out.
- `pnpm icons clean` deletes **all** unpicked drafts, including other people's — remove only your own folders under `.cache/variants/<set>/<key>`.
- A batch renders everything first and traces at the end; if stopped midway, `pnpm icons retrace <set>` traces what finished, then `gen` renders the rest.
- Don't change `tools/generator/src/styles.ts` prompts or the tracers casually: they're tuned together and apply to every icon (`pnpm icons retrace all` re-applies a tracer change).

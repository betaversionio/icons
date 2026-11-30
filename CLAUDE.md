# BetaIcons — Claude Code context

A library and website of **recolourable 3D icons**. A local image model draws each icon; a tracer turns the render into a tiny layered SVG (~7 KB) whose colours come from two CSS variables, `--icon-primary` and `--icon-secondary`. One icon, any brand colours.

Turborepo + pnpm, Node 26. Apple Silicon Mac required for generation (mflux).

## Layout

| Path | Package | What |
|------|---------|------|
| `catalog/<set>.json` | — | **Source of truth**: what to draw. One file per set (title, style, icons with key/subject/tags). Schema: `catalog/_schema.json`. |
| `tools/generator` | `@icons/generator` | CLI (`pnpm icons …`): render with the model, trace to SVG, variants, review, pick. Plain TS run by Node 26 (no build). |
| `tools/generator/python` | — | Tracers (`trace_3d.py`, `trace_flat.py`), run with `uv run` (deps declared inline). |
| `packages/library` | `@betaversion/icons` | The finished SVGs (`svg/<set>/<key>.svg` 3D + `<key>.flat.svg` flat, committed) and `dist/` (manifest + typed module, built). |
| `packages/react`, `packages/react-native` | `@betaversion/icons-react`, `@betaversion/icons-react-native` | One component per icon (`<WeatherRain size primary secondary title />`, `IconProvider` for defaults), generated from the library by `scripts/build.ts` into `dist/` (built, not committed): `dist/runtime.js` (IconProvider + factory, one shared context), `dist/icons/<Name>.js` per icon (subpath export `pkg/<Name>`; React Native should use these, Metro keeps unused exports), `dist/index.js` re-exporting all. Native uses `react-native-svg`; web falls back to the CSS variables. |
| `packages/ui` | `@icons/ui` | shadcn/ui (new-york, zinc, lucide) components + theme, same setup as exostudy's `@exo/ui`. Import `@icons/ui/components/<name>`; add new ones from shadcn into `src/components/ui/` and export them in `src/index.ts`. |
| `apps/web` | `@icons/web` | Next.js 16 site on port 3005: browse, search, recolour, animate, download SVG/PNG. |
| `renders/<set>/<key>.png` | — | The kept render behind each library SVG: the source art. **Committed**: re-trace (or trace into a new style) without the model. `renders/_experiments/` holds prompt/tracer tests. |
| `.cache/variants/` | — | Unpicked drafts from `--variants`. Gitignored and disposable (`pnpm icons clean`); `pick` copies the chosen draft into `renders/`. |

## Commands

```bash
pnpm install
pnpm dev                     # library build + website on http://localhost:3005
pnpm build                   # build everything (turbo)
pnpm type-check | pnpm lint

pnpm icons list              # sets, counts, what's missing
pnpm icons doctor            # mflux + uv installed? catalog valid?
pnpm icons new <set> --title "Title" [--style 3d|flat]
pnpm icons gen <set|all>                 # only icons without an SVG, straight into the library
pnpm icons gen <set> key1 key2           # (re)make named icons
pnpm icons gen <set> --variants 4        # 4 drafts per icon into .cache/variants + review page
pnpm icons review                        # rebuild .cache/variants/review.html
pnpm icons pick <set> <key> <seed>       # keep one draft
pnpm icons retrace <set|all> [keys…]     # re-trace kept renders after changing a tracer (no model)
pnpm icons clean                         # drop unpicked drafts (all of them: prefer deleting your own .cache/variants/<set>/<key>)
pnpm icons sheet <set|set/key…> [--drafts]  # contact sheet PNG (.cache/sheets/) to review icons or pending drafts by eye
pnpm icons image "<prompt>" [--size 1024x576] [--count N] [--seed N] [--out f.png]  # a normal image, same local model, no icon style/tracing
node tools/generator/scripts/import-exostudy.ts <exostudy> [--flat-only]  # import exostudy's icon sets (see the script)
node tools/generator/scripts/readme-images.ts   # re-bake docs/readme/*.svg (the README's recolour demo) after a library build
uv run apps/web/scripts/site-assets.py          # favicons + og.png share image (after a library build; the icon count is in og.png)
pnpm --filter @betaversion/icons build       # rebuild the manifest after adding SVGs
```

Timing on an M5 Pro: ~10 s per render; a `gen` run renders everything in one process (`python/render_batch.py`, one model load) and traces in parallel. About 1 render in 4 needs a re-roll, so default to **one draft per icon** and use `--variants 3` only for re-rolls: ~15 s per finished icon instead of ~35 s.

The batch renderer must call `mx.clear_cache()` after every image: MLX otherwise keeps ~8 GB of freed GPU memory per render, the Mac starts swapping and renders slow from 10 s to 40 s.

## Skills

- `.claude/skills/betaicons-generator/`: the full workflow for adding/re-rolling icons and generating normal images here (use it when asked to make icons).
- `skills/betaicons/`: the public skill for *using* BetaIcons in other projects (search by meaning via `scripts/betaicons.mjs`, which reads the live `llms-full.txt`; add via npm or SVG). Linked into `.claude/skills/betaicons`. Users install it with `npx degit betaversionio/icons/skills/betaicons ~/.claude/skills/betaicons`.
- The library manifest includes `description` (the subject minus model instructions); search on the site, in `llms-full.txt` and in the skill matches it, so subjects double as search text.

## Making a new set (the workflow)

1. `pnpm icons new travel --title "Travel"` → edit `catalog/travel.json`.
2. `pnpm icons gen travel` → one draft per icon straight into the library. Check them (`pnpm dev`, both 3D and Flat, 2–3 palettes).
3. Re-roll the bad ones with drafts: `pnpm icons gen travel suitcase --variants 3 --seed 500`, open the printed `review.html`, keep one with `pnpm icons pick travel suitcase 601`. If every draft gets the object wrong, reword the subject first.
4. `pnpm --filter @betaversion/icons build` (or just `pnpm dev`) and check them on the site in several palettes.
5. Commit `catalog/travel.json`, `renders/travel/` and `packages/library/svg/travel/`.

## Writing good subjects (this decides quality)

- Describe **2–3 concrete objects**, not concepts: "a cardboard box with a metal zipper across its lid", not "compression".
- **No writing**: paper, signs and screens invite fake text. Add "no letters, no numbers, no writing anywhere".
- **Don't name colours**: the style prompt fixes the inks (orange + blue for 3D) that the tracer separates. Other colours trace badly.
- Icons are seen at 40–80 px; drop fine detail.
- Check in 2–3 palettes (the review page does). A part that vanishes in one palette needs a re-roll.

## How the SVGs work (don't break this)

- Styles live in `tools/generator/src/styles.ts`: a prompt template (`SUBJECT` is replaced) + the tracer for it. **The prompt's inks and the tracer's colour classification must match**; change them together and re-check old sets with `pnpm icons retrace all`.
- 3D layers, bottom to top: `shadow` (primary, 14%), `base` (secondary), `primary`, `light` (white 38%), `dark` (black 24%). Solid, distinct face tones are what read as 3D (smooth multi-step shading was tried and looked less convincing). The tracer finds faces first (areas between sharp shading edges) so tones follow real faces, not the model's grain. The biggest face of each colour stays the plain brand colour; only faces more than `DELTA` lighter/darker get the light/dark layer (fewer, calmer tones than a forced 3-way split, which was tried and looked busier). Flat: `backdrop`, `shade`, `fill`, `line`.
- **Flat version**: `trace_3d.py … --flat <key>.flat.svg` traces the *same render* a second way (the generator always does this for 3d icons): flat two-tone = `base` + `primary` solid fills + the `dark` faces as one flat shade (black 18%); no highlights, shadow or lines (line art and plain solid were tried and looked worse). Same crop as the 3D icon. Components take `variant="flat"`; the site has a 3D/Flat switch. No extra model time.
- Fills are `var(--icon-primary, #2E6DFF)` / `var(--icon-secondary, #FF8A00)`. Set the variables on any ancestor to recolour. `iconSvg(icon, primary, secondary)` in `@betaversion/icons` bakes colours in for downloads.
- The root `<g id="i">` lets pages draw a file with `<use href="file.svg#i">` and still pass the variables through.
- Animations are CSS on the whole SVG (`.anim-float|pop|wiggle` in `apps/web/app/globals.css`). Per-layer animation is possible because layers are separate `<path>`s.

## Publishing and the website

- npm: `@betaversion/icons` (packages/library), `@betaversion/icons-react`, `@betaversion/icons-react-native`. Everything else is private. To release, bump `version` in all three `package.json`s (keep them equal), commit, then `git tag vX.Y.Z && git push origin vX.Y.Z`; `.github/workflows/publish.yml` builds, type-checks and publishes with the org's `NPM_TOKEN` (skips versions already on npm). Each package's `README.md` is its npm page.
- Website: `.github/workflows/pages.yml` deploys every push to `main` to https://betaversionio.github.io/icons/ (static export, `output: "export"`; `PAGES_BASE_PATH` sets `basePath`). Next doesn't add `basePath` to metadata URLs, so `app/layout.tsx` prefixes them; no `cacheComponents` (PPR can't be used with static export).

## Conventions

- Keys and set ids are kebab-case and stable: they are file names, public ids (`set/key`) and React component names (`set-key` in PascalCase, e.g. `WeatherPartlyCloudy`). Renaming one breaks users.
- Never hand-edit generated SVGs: fix the subject or the tracer and regenerate.
- `"locked": true` on a catalog icon keeps its current SVG: `retrace` skips it. Used where our tracer loses fine detail the original SVG has (3 imported exostudy icons).
- 18 sets (School, School Subjects, Guides, …) came from exostudy (`packages/brand/icons` + its `apps/web/scripts/icons/*.tsv` and `renders-*`). Icons with a kept render were re-traced; the rest keep exostudy's SVG with a flat version built from its layers (`flatFromSvg`).
- `packages/library/dist` is build output; only `svg/` is committed.
- Website state lives in the URL (nuqs, `components/gallery-url.tsx`): `?icon=set/key&set=…&q=…&p=HEX&s=HEX&style=flat&anim=…&bg=…&size=…`; defaults are left out. Keep params short and stable, they're shared links.
- SEO: metadata in `app/layout.tsx`, site URL/name in `lib/site.ts`; `manifest.ts`, `robots.ts`, `sitemap.ts`, `llms.txt/`, `llms-full.txt/` are static routes generated from the library.
- Website icons: `iconsax-react`, like exostudy. Always pass `color="currentColor"` (its default is a fixed dark grey that vanishes in dark mode); `variant="Bulk"`/`"Bold"` for selected or emphasised states. Font: Poppins (`--font-poppins`).
- Website UI: build with `@icons/ui` components (not hand-rolled inputs/modals). The app's `globals.css` imports `@icons/ui/globals.css` and `@source`s the package so Tailwind sees its classes.
- Website code: Next.js 16 has breaking changes vs older versions. Read `apps/web/AGENTS.md` and the bundled docs in `apps/web/node_modules/next/dist/docs/` before using Next APIs.
- Icon SVG markup is rendered with `dangerouslySetInnerHTML`: fine only because it comes from our own library. Never render user-supplied SVG that way.

## Setup on a new machine

```bash
brew install uv
uv tool install mflux                 # Apple Silicon only
pnpm install && pnpm icons doctor
```

The model (`filipstrand/Z-Image-Turbo-mflux-4bit`, ~6 GB) downloads on the first render. Override with `ICONS_MODEL=…`. The model is Apache 2.0 (commercial use allowed); BetaIcons itself is MIT (`LICENSE`, copied into each published package).

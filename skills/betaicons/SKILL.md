---
name: betaicons
description: Find and add BetaIcons — 500+ free (MIT) recolourable 3D and flat icons — to a project, in the project's own brand colours. Use when the user wants icons, 3D icons, illustrative icons, empty-state or feature icons, or asks for BetaIcons / @betaversion/icons, in React, React Native, Next.js, plain HTML or any web stack. Searches by meaning (e.g. "rocket", "frying pan", "empty inbox"), then installs the package or saves the SVG.
---

# BetaIcons

BetaIcons are small layered SVGs (≈5 KB) in two styles, **3D** and **flat**. Every icon takes exactly two colours, `primary` and `secondary`, so they match any brand. Ids are `<category>/<name>` (e.g. `developer/deploy`); React components are the id in PascalCase (`DeveloperDeploy`). Site: https://betaversionio.github.io/icons/

## 1. Find the icon

Use the bundled script (Node 18+, no dependencies; needs internet). Run it from this skill's directory:

```bash
node scripts/betaicons.mjs search <words…>            # e.g. search empty inbox · search rocket · search shopping cart
node scripts/betaicons.mjs search <words> --set food  # within one category
node scripts/betaicons.mjs sets                       # all categories and counts
```

Each hit shows the id, the React component, tags and `shows:` (what the icon depicts). Search matches names, tags and what's drawn, so describe the *object* ("frying pan"), not only the concept ("cooking"). Every word must match; if nothing comes back, try fewer or different words, or browse `sets`. Pick by `shows:` — it tells you what the user will actually see. Show the user your pick (or 2–3 options) when the choice is a matter of taste.

If no icon fits, say so and suggest the closest one; don't invent ids. Missing icons can be requested at https://github.com/betaversionio/icons/issues.

## 2. Pick the colours

Use the project's brand colours, not the defaults (blue `#2E6DFF`, orange `#FF8A00`). Look in the Tailwind config, `globals.css` / CSS custom properties (`--primary`, `--brand`…), the theme file, or ask. `primary` is the main/darker part of each icon, `secondary` the body. Prefer setting them **once** (provider or CSS variables) over repeating them on every icon.

## 3. Add it the way the project works

**React / Next.js** (preferred for React projects):

```bash
npm install @betaversion/icons-react      # or pnpm add / yarn add, matching the project's lockfile
```

```tsx
import { DeveloperDeploy } from '@betaversion/icons-react';

<DeveloperDeploy size={48} primary="#7C3AED" secondary="#10B981" />
<DeveloperDeploy size={48} variant="flat" title="Deploy" />   // title = accessible name; omit for decorative icons
```

Set colours and style for the whole app once, near the root:

```tsx
import { IconProvider } from '@betaversion/icons-react';

<IconProvider primary="#7C3AED" secondary="#10B981" variant="3d">{children}</IconProvider>
```

Without colour props the icons read the CSS variables `--icon-primary` / `--icon-secondary`, so a stylesheet can theme them too (e.g. per dark mode). Each icon is its own export; bundles only include what's imported (per-icon files also work: `import DeveloperDeploy from '@betaversion/icons-react/DeveloperDeploy'`). Props: `size` (default 24), `primary`, `secondary`, `variant` (`'3d' | 'flat'`), `title`, plus any SVG prop (`className`, `style`, `aria-*`).

**React Native / Expo:**

```bash
npm install @betaversion/icons-react-native react-native-svg   # Expo: npx expo install react-native-svg
```

Same components and props. **Import each icon from its own file** — Metro doesn't drop unused exports, so a root import would bundle all icons (≈2 MB):

```tsx
import DeveloperDeploy from '@betaversion/icons-react-native/DeveloperDeploy';
import { IconProvider } from '@betaversion/icons-react-native';   // still from the root; applies to per-icon imports
```

There are no CSS variables in React Native, so pass colours as props or via its `IconProvider`.

**Plain HTML, Vue, Svelte, Angular, email, anything else** — use the SVG file:

```bash
node scripts/betaicons.mjs get developer/deploy --out public/icons/developer-deploy.svg
node scripts/betaicons.mjs get developer/deploy --flat --out public/icons/developer-deploy-flat.svg
node scripts/betaicons.mjs get developer/deploy --primary '#7C3AED' --secondary '#10B981' --out public/icons/deploy.svg
```

- Without `--primary/--secondary` the file keeps its CSS variables. Then inline it, or reference it with `<use>` so the variables pass through:
  ```html
  <svg viewBox="0 0 100 100" width="48" height="48" style="--icon-primary:#7C3AED; --icon-secondary:#10B981">
    <use href="/icons/developer-deploy.svg#i" />
  </svg>
  ```
- `<img src="…svg">`, CSS `background-image`, emails and design tools can't pass CSS variables in — use `--primary/--secondary` to bake the colours into the file for those.
- Direct URLs (CDN): `https://cdn.jsdelivr.net/gh/betaversionio/icons@main/packages/library/svg/<id>.svg` (flat: `<id>.flat.svg`).

**JavaScript, no React** (server rendering, canvas, generating files):

```ts
import { getIcon, iconSvg, icons } from '@betaversion/icons';   // npm install @betaversion/icons
const svg = iconSvg(getIcon('developer/deploy')!, '#7C3AED', '#10B981', 'flat');  // SVG string, colours baked in
```

## Tips

- Icons are designed to read at 24–80 px; use the same style (all 3D or all flat) within one screen.
- Before `npm install`, you can confirm the package is published: `npm view @betaversion/icons-react version`. If it isn't available, use the SVG files instead.
- Licence: MIT — free for commercial use; no attribution needed in the product.

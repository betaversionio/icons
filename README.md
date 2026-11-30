<div align="center">

<h1>BetaIcons</h1>

<p><strong>500+ recolourable 3D icons. One SVG, any brand colours.</strong></p>

<p>Every icon comes in <strong>3D</strong> and <strong>flat</strong>, takes your two colours through two CSS variables,<br>
and weighs about 5 KB. Use them as SVG, PNG, or React and React Native components.</p>

<p>
<img src="packages/library/svg/essentials/settings.svg" width="56" alt="Settings">
<img src="packages/library/svg/developer/deploy.svg" width="56" alt="Deploy">
<img src="packages/library/svg/ai/robot.svg" width="56" alt="Robot">
<img src="packages/library/svg/payments/wallet.svg" width="56" alt="Wallet">
<img src="packages/library/svg/community/badge.svg" width="56" alt="Badge">
<img src="packages/library/svg/devices/laptop.svg" width="56" alt="Laptop">
<img src="packages/library/svg/media/microphone.svg" width="56" alt="Microphone">
<img src="packages/library/svg/subjects/science.svg" width="56" alt="Science">
<img src="packages/library/svg/weather/partly-cloudy.svg" width="56" alt="Partly cloudy">
<img src="packages/library/svg/campus/lab.svg" width="56" alt="Lab">
<img src="packages/library/svg/developer/database.svg" width="56" alt="Database">
<img src="packages/library/svg/states/all-done.svg" width="56" alt="All done">
</p>
<p>
<img src="packages/library/svg/essentials/settings.flat.svg" width="56" alt="Settings, flat">
<img src="packages/library/svg/developer/deploy.flat.svg" width="56" alt="Deploy, flat">
<img src="packages/library/svg/ai/robot.flat.svg" width="56" alt="Robot, flat">
<img src="packages/library/svg/payments/wallet.flat.svg" width="56" alt="Wallet, flat">
<img src="packages/library/svg/community/badge.flat.svg" width="56" alt="Badge, flat">
<img src="packages/library/svg/devices/laptop.flat.svg" width="56" alt="Laptop, flat">
<img src="packages/library/svg/media/microphone.flat.svg" width="56" alt="Microphone, flat">
<img src="packages/library/svg/subjects/science.flat.svg" width="56" alt="Science, flat">
<img src="packages/library/svg/weather/partly-cloudy.flat.svg" width="56" alt="Partly cloudy, flat">
<img src="packages/library/svg/campus/lab.flat.svg" width="56" alt="Lab, flat">
<img src="packages/library/svg/developer/database.flat.svg" width="56" alt="Database, flat">
<img src="packages/library/svg/states/all-done.flat.svg" width="56" alt="All done, flat">
</p>

</div>

---

## One icon, any colours

Most 3D icon packs ship as fixed-colour PNGs. BetaIcons are real vector SVGs with their shading
rebuilt as light and dark layers, so they keep their depth in **whatever two colours you give them**.

| | Ocean | Grape | Rose | Slate |
|---|:---:|:---:|:---:|:---:|
| **3D** | <img src="docs/readme/developer-deploy-ocean.svg" width="64"> <img src="docs/readme/ai-robot-ocean.svg" width="64"> | <img src="docs/readme/developer-deploy-grape.svg" width="64"> <img src="docs/readme/ai-robot-grape.svg" width="64"> | <img src="docs/readme/developer-deploy-rose.svg" width="64"> <img src="docs/readme/ai-robot-rose.svg" width="64"> | <img src="docs/readme/developer-deploy-slate.svg" width="64"> <img src="docs/readme/ai-robot-slate.svg" width="64"> |
| **Flat** | <img src="docs/readme/payments-wallet-ocean-flat.svg" width="64"> <img src="docs/readme/essentials-settings-ocean-flat.svg" width="64"> | <img src="docs/readme/payments-wallet-grape-flat.svg" width="64"> <img src="docs/readme/essentials-settings-grape-flat.svg" width="64"> | <img src="docs/readme/payments-wallet-rose-flat.svg" width="64"> <img src="docs/readme/essentials-settings-rose-flat.svg" width="64"> | <img src="docs/readme/payments-wallet-slate-flat.svg" width="64"> <img src="docs/readme/essentials-settings-slate-flat.svg" width="64"> |

## Why BetaIcons

- **500+ icons in 40+ categories:** everyday UI, developer tools, AI, shopping, travel, food, home, health, sports, animals, education and more.
- **3D and flat:** every icon in both styles, the same shape and framing, so you can switch style without redesigning.
- **Your brand colours:** set `--icon-primary` and `--icon-secondary` once and every icon follows. No re-exporting.
- **Tiny, sharp SVGs:** about 5 KB per icon (median), crisp from 16 px to a full hero image.
- **Light and dark ready:** shading is drawn as white and black overlays, so icons read on any background.
- **Made for code:** React and React Native components with TypeScript types, tree-shaken so you ship only what you use.
- **Animate for free:** float, pop and wiggle presets, and each layer is a separate path you can animate yourself.
- **Browse, recolour, download:** [the website](https://betaversionio.github.io/icons/) lets you search, try palettes, and download SVG or PNG (64–1024 px) or copy ready-made code.

## Use them

| Package | Install |
|---|---|
| [`@betaversion/icons`](https://www.npmjs.com/package/@betaversion/icons): the SVG files + helpers | `npm install @betaversion/icons` |
| [`@betaversion/icons-react`](https://www.npmjs.com/package/@betaversion/icons-react): React components | `npm install @betaversion/icons-react` |
| [`@betaversion/icons-react-native`](https://www.npmjs.com/package/@betaversion/icons-react-native): React Native | `npm install @betaversion/icons-react-native react-native-svg` |

Or browse and download single icons at **[betaversionio.github.io/icons](https://betaversionio.github.io/icons/)**.

### SVG + CSS

Every SVG reads its colours from two CSS variables. Set them on the icon or any parent:

```css
.brand {
  --icon-primary: #7c3aed;
  --icon-secondary: #10b981;
}
```

```html
<!-- inline, or reference the file and keep the variables working: -->
<svg class="brand" viewBox="0 0 100 100" width="48" height="48">
  <use href="/icons/developer/deploy.svg#i" />
</svg>
```

Flat versions sit next to the 3D ones: `developer/deploy.flat.svg`.

### React

```tsx
import { DeveloperDeploy, IconProvider } from '@betaversion/icons-react';

<DeveloperDeploy size={48} primary="#7C3AED" secondary="#10B981" />
<DeveloperDeploy size={48} variant="flat" title="Deploy" />

// or set colours and style once for the whole app
<IconProvider primary="#7C3AED" secondary="#10B981" variant="flat">
  <App />
</IconProvider>
```

Without colour props the components use the CSS variables, so a stylesheet can theme them too.

### React Native

```tsx
import { DeveloperDeploy } from '@betaversion/icons-react-native'; // needs react-native-svg

<DeveloperDeploy size={48} primary="#7C3AED" secondary="#10B981" />
```

### Plain JavaScript

```ts
import { getIcon, iconSvg } from '@betaversion/icons';

const svg = iconSvg(getIcon('developer/deploy')!, '#7C3AED', '#10B981', 'flat'); // colours baked in
```

Component names are the category and icon name in PascalCase: `weather/partly-cloudy` → `WeatherPartlyCloudy`.


## Use with AI coding agents

BetaIcons ships an [Agent Skill](skills/betaicons/SKILL.md): Claude Code (and other tools that read `SKILL.md` skills) can then find the right icon by meaning ("an empty inbox", "a frying pan") and add it to your project in your brand colours, as a React component, React Native component or SVG file.

```bash
# for all your projects
npx degit betaversionio/icons/skills/betaicons ~/.claude/skills/betaicons
# or just one project
npx degit betaversionio/icons/skills/betaicons .claude/skills/betaicons
```

Agents that don't use skills can read [llms.txt](https://betaversionio.github.io/icons/llms.txt) and the full index in [llms-full.txt](https://betaversionio.github.io/icons/llms-full.txt).

## Categories

<!-- categories:start (generated by tools/generator/scripts/readme-images.ts) -->
| Category | Icons | | Category | Icons |
|---|---:|---|---|---:|
| School | 46 | | HR & Payroll | 9 |
| School Subjects | 32 | | Security | 9 |
| School Life | 28 | | Community | 8 |
| Developer | 23 | | Library | 8 |
| Essentials | 23 | | Payments | 8 |
| Travel | 20 | | Vehicles | 8 |
| Food & Drink | 18 | | Announcements | 7 |
| Guides | 17 | | Communication | 7 |
| Home | 17 | | Empty States | 7 |
| Sports & Games | 16 | | Files | 7 |
| Animals | 14 | | Careers | 6 |
| Office | 14 | | Events | 6 |
| Shopping | 14 | | Game | 6 |
| Tools | 14 | | Media | 6 |
| Nature | 13 | | Weather | 6 |
| Campus | 12 | | AI | 5 |
| Health | 11 | | AI Assistant | 5 |
| Leave | 11 | | Gate Pass | 5 |
| Architecture | 10 | | Notifications | 5 |
| Certificates | 10 | | Activity | 4 |
| Devices | 10 | | Articles | 2 |
| Website | 10 | | Places | 1 |
<!-- categories:end -->

## How they're made

1. **Drawn** by an open image model (Z-Image-Turbo) running locally on a Mac, from a short description of each icon.
2. **Traced** into layered vector paths. The tracer finds each face of the object, so shading follows real edges instead of noise.
3. **Split** into a base, a primary part, and light and dark overlays, which is what lets one file take any two colours.
4. **Flattened** from the same render into the flat style: same shape, solid colours and one flat shade.

New icons take about 10 seconds to draw and a second to trace.

## Run it locally

```bash
pnpm install
pnpm dev                                  # website on http://localhost:3005
pnpm icons list                           # categories, counts, what's missing
pnpm icons gen <category>                 # draw missing icons (Apple Silicon + mflux)
```

The full workflow, prompt tips and how the SVGs work are in [CLAUDE.md](./CLAUDE.md).

## License

[MIT](./LICENSE) © BetaVersion.IO. Free for personal and commercial use, including in apps, websites and products you sell; keep the licence notice in copies of the package. No credit required in your designs, but it's always appreciated.

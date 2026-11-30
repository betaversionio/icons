# @betaversion/icons-react

**500+ recolourable 3D and flat icons as React components.** Part of [BetaIcons](https://betaversionio.github.io/icons/).

<p>
<img src="https://raw.githubusercontent.com/betaversionio/icons/main/packages/library/svg/essentials/settings.svg" width="48" alt="">
<img src="https://raw.githubusercontent.com/betaversionio/icons/main/packages/library/svg/developer/deploy.svg" width="48" alt="">
<img src="https://raw.githubusercontent.com/betaversionio/icons/main/packages/library/svg/ai/robot.svg" width="48" alt="">
<img src="https://raw.githubusercontent.com/betaversionio/icons/main/packages/library/svg/payments/wallet.svg" width="48" alt="">
<img src="https://raw.githubusercontent.com/betaversionio/icons/main/packages/library/svg/devices/laptop.svg" width="48" alt="">
<img src="https://raw.githubusercontent.com/betaversionio/icons/main/packages/library/svg/subjects/science.svg" width="48" alt="">
<img src="https://raw.githubusercontent.com/betaversionio/icons/main/packages/library/svg/essentials/settings.flat.svg" width="48" alt="">
<img src="https://raw.githubusercontent.com/betaversionio/icons/main/packages/library/svg/developer/deploy.flat.svg" width="48" alt="">
<img src="https://raw.githubusercontent.com/betaversionio/icons/main/packages/library/svg/ai/robot.flat.svg" width="48" alt="">
<img src="https://raw.githubusercontent.com/betaversionio/icons/main/packages/library/svg/payments/wallet.flat.svg" width="48" alt="">
</p>

## Install

```bash
npm install @betaversion/icons-react
```

## Use

```tsx
import { DeveloperDeploy, WeatherRain } from '@betaversion/icons-react';

<DeveloperDeploy size={48} primary="#7C3AED" secondary="#10B981" />
<WeatherRain size={32} variant="flat" title="Rain" />
```

Set colours, size and style once for a whole app:

```tsx
import { IconProvider } from '@betaversion/icons-react';

<IconProvider primary="#7C3AED" secondary="#10B981" variant="flat">
  <App />
</IconProvider>
```

Without colour props, icons use the CSS variables `--icon-primary` / `--icon-secondary` (falling back to blue and orange), so a stylesheet can theme them too.

## Props

| Prop | Type | Default | |
|---|---|---|---|
| `size` | `number \| string` | `24` | width and height |
| `primary` | `string` | | brand colour 1 |
| `secondary` | `string` | | brand colour 2 |
| `variant` | `'3d' \| 'flat'` | `'3d'` | 3D or flat style |
| `title` | `string` | | accessible name; without it the icon is decorative (`aria-hidden`) |
| *any SVG prop* | | | `className`, `style`, `onClick`, `aria-*`… |

Props on an icon win over `IconProvider`.

## Icon names

Each component is the category and icon name in PascalCase: `weather/partly-cloudy` → `WeatherPartlyCloudy`, `essentials/settings` → `EssentialsSettings`. Find any icon and copy its code at **[betaversionio.github.io/icons](https://betaversionio.github.io/icons/)**.

## One file per icon

Every icon is also its own entry point, so only that icon is loaded:

```tsx
import WeatherRain from '@betaversion/icons-react/WeatherRain';   // or: import { WeatherRain } from '@betaversion/icons-react/WeatherRain'
```

Importing from the package root is fine for production builds (bundlers drop unused icons, there are no side effects); per-icon imports also keep dev servers fast. `IconProvider` (from the root) applies to both.

## License

[MIT](https://github.com/betaversionio/icons/blob/main/LICENSE) © BetaVersion.IO. Free for personal and commercial use, including in apps, websites and products you sell; keep the licence notice in copies of the package. No credit required in your designs, but it's always appreciated.

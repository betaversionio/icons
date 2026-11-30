# @betaversion/icons-react-native

**500+ recolourable 3D and flat icons as React Native components.** Part of [BetaIcons](https://betaversionio.github.io/icons/).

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
npm install @betaversion/icons-react-native react-native-svg
```

## Use

```tsx
import DeveloperDeploy from '@betaversion/icons-react-native/DeveloperDeploy';
import WeatherRain from '@betaversion/icons-react-native/WeatherRain';

<DeveloperDeploy size={48} primary="#7C3AED" secondary="#10B981" />
<WeatherRain size={32} variant="flat" title="Rain" />
```

Set colours, size and style once for a whole app:

```tsx
import { IconProvider } from '@betaversion/icons-react-native';

<IconProvider primary="#7C3AED" secondary="#10B981" variant="flat">
  <App />
</IconProvider>
```

React Native has no CSS variables, so colours come from props, `IconProvider`, or the defaults (blue `#2E6DFF`, orange `#FF8A00`). Works with Expo.

## Props

| Prop | Type | Default | |
|---|---|---|---|
| `size` | `number \| string` | `24` | width and height |
| `primary` | `string` | | brand colour 1 |
| `secondary` | `string` | | brand colour 2 |
| `variant` | `'3d' \| 'flat'` | `'3d'` | 3D or flat style |
| `title` | `string` | | accessibility label; without it the icon is decorative |
| *any react-native-svg prop* | | | `style`, `opacity`, `testID`… |

Props on an icon win over `IconProvider`.

## Icon names

Each component is the category and icon name in PascalCase: `weather/partly-cloudy` → `WeatherPartlyCloudy`, `essentials/settings` → `EssentialsSettings`. Find any icon and copy its code at **[betaversionio.github.io/icons](https://betaversionio.github.io/icons/)**.

## One file per icon

Every icon is also its own entry point, so only that icon is loaded:

```tsx
import WeatherRain from '@betaversion/icons-react-native/WeatherRain';   // or: import { WeatherRain } from '@betaversion/icons-react-native/WeatherRain'
```

**Use this in React Native.** Metro doesn't drop unused exports, so importing from the package root bundles every icon (≈2 MB); per-icon imports bundle only the ones you use. `IconProvider` (from the root) still applies to them.

## License

[MIT](https://github.com/betaversionio/icons/blob/main/LICENSE) © BetaVersion.IO. Free for personal and commercial use, including in apps, websites and products you sell; keep the licence notice in copies of the package. No credit required in your designs, but it's always appreciated.

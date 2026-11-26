# @betaversion/icons

**500+ recolourable 3D and flat SVG icons that take any two brand colours.** Part of [BetaIcons](https://betaversionio.github.io/icons/).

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

Every icon is a small layered SVG (about 5 KB) whose colours come from two CSS variables, so one file works in any palette, in 3D or flat.

## Install

```bash
npm install @betaversion/icons
```

## Use the SVG files

The files ship in the package: `@betaversion/icons/svg/<category>/<name>.svg` (3D) and `<name>.flat.svg` (flat). Colour them with CSS on the icon or any parent:

```css
.brand {
  --icon-primary: #7c3aed;
  --icon-secondary: #10b981;
}
```

```html
<svg class="brand" viewBox="0 0 100 100" width="48" height="48">
  <use href="/icons/developer/deploy.svg#i" />
</svg>
```

Copy the files you need into your public folder; `<use href="…#i">` keeps the CSS variables working. Without them, icons fall back to blue `#2E6DFF` and orange `#FF8A00`.

## Use it from JavaScript

```ts
import { sets, icons, getIcon, iconSvg, iconMarkup } from '@betaversion/icons';

const icon = getIcon('developer/deploy')!;
iconSvg(icon, '#7C3AED', '#10B981');          // SVG string, colours baked in (downloads, emails, canvas)
iconSvg(icon, '#7C3AED', '#10B981', 'flat');  // the flat version
iconMarkup(icon, 'flat');                     // SVG string that still uses the CSS variables
```

| Export | What it is |
|---|---|
| `sets` | every category: `id`, `title`, `description`, `count` |
| `icons` | every icon: `id` (`set/key`), `name`, `tags`, `component`, `svg`, `flat` |
| `getIcon(id)` | one icon by id, e.g. `'weather/rain'` |
| `iconSvg(icon, primary, secondary, variant?)` | the SVG with colours baked in |
| `iconMarkup(icon, variant?)` | the SVG using the CSS variables |
| `iconLayers(icon, variant?)` | the paths, for custom renderers |

`@betaversion/icons/manifest.json` has the same data as plain JSON.

## Also available

- [`@betaversion/icons-react`](https://www.npmjs.com/package/@betaversion/icons-react): one React component per icon
- [`@betaversion/icons-react-native`](https://www.npmjs.com/package/@betaversion/icons-react-native): the same for React Native

Browse, recolour and download every icon at **[betaversionio.github.io/icons](https://betaversionio.github.io/icons/)**.

## License

[MIT](https://github.com/betaversionio/icons/blob/main/LICENSE) © BetaVersion.IO. Free for personal and commercial use, including in apps, websites and products you sell; keep the licence notice in copies of the package. No credit required in your designs, but it's always appreciated.

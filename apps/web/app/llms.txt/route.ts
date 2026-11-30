import { icons, sets } from '@betaversion/icons';
import { DESCRIPTION, LINKS, NAME, SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

/** llms.txt (https://llmstxt.org): what BetaIcons is and how an AI agent should use it. */
export function GET() {
  const example = icons.find((i) => i.id === 'developer/deploy') ?? icons[0]!;
  const body = `# ${NAME}

> ${DESCRIPTION}

Every icon is a layered SVG (about 5 KB) in two styles: 3D and flat. Colours come from two CSS
variables, \`--icon-primary\` and \`--icon-secondary\` (defaults: #2E6DFF blue, #FF8A00 orange), set
on the icon or any parent. Icon ids are \`<category>/<name>\`, e.g. \`${example.id}\`.

## Get an icon

- SVG (3D): ${LINKS.cdn}/<category>/<name>.svg, e.g. ${LINKS.cdn}/${example.set}/${example.key}.svg
- SVG (flat): ${LINKS.cdn}/<category>/<name>.flat.svg
- React: \`npm install @betaversion/icons-react\`, then \`import { ${example.component} } from '@betaversion/icons-react'\` and \`<${example.component} size={48} primary="#7C3AED" secondary="#10B981" variant="flat" />\`
- React Native: \`npm install @betaversion/icons-react-native react-native-svg\`, same components and props
- JavaScript: \`import { getIcon, iconSvg } from '@betaversion/icons'\`; \`iconSvg(getIcon('${example.id}'), '#7C3AED', '#10B981', 'flat')\` returns the SVG with colours baked in
- Component names are the id in PascalCase: \`weather/partly-cloudy\` → \`WeatherPartlyCloudy\`

## Find an icon

- Agent skill (Claude Code and other SKILL.md tools): ${LINKS.github}/tree/main/skills/betaicons — search by meaning and add icons in the project's colours
- [Full icon list](${SITE_URL}/llms-full.txt): every id, component name and search tags
- [Website](${SITE_URL}/): search, recolour, download SVG/PNG, copy code

## Categories

${sets.map((s) => `- ${s.title} (\`${s.id}\`, ${s.count} icons): ${s.description}`).join('\n')}

## Links

- [GitHub](${LINKS.github})
- [@betaversion/icons on npm](${LINKS.npm}): SVG files + helpers
- [@betaversion/icons-react on npm](${LINKS.npmReact})
- [@betaversion/icons-react-native on npm](${LINKS.npmNative})
- License: MIT, free for commercial use, no attribution required in designs
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

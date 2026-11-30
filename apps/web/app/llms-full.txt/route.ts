import { icons, sets } from '@betaversion/icons';
import { LINKS, NAME } from '@/lib/site';

export const dynamic = 'force-static';

/** Every icon, grouped by category: id, component name, tags. For AI agents picking an icon. */
export function GET() {
  const sections = sets.map((s) => {
    const rows = icons
      .filter((i) => i.set === s.id)
      .map((i) => `- \`${i.id}\` — ${i.name} — <${i.component} /> — ${i.tags.join(', ')} — shows: ${i.description}`);
    return `## ${s.title} (\`${s.id}\`)\n\n${s.description}\n\n${rows.join('\n')}`;
  });
  const body = `# ${NAME}: all ${icons.length} icons

Format: \`id\` — name — React component — search tags — shows: what the icon depicts.
SVG: ${LINKS.cdn}/<id>.svg (3D) or <id>.flat.svg (flat). React: import the component from @betaversion/icons-react.

${sections.join('\n\n')}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

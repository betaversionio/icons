/**
 * Imports the 3D icon sets from an exostudy checkout (same pipeline, older copy):
 *
 *   node tools/generator/scripts/import-exostudy.ts /path/to/exostudy
 *
 * For each set: catalog/<id>.json from its .tsv list (key<TAB>subject), the kept
 * render (if any) into renders/<id>/, and the SVG into packages/library/svg/<id>/.
 * Then run `pnpm icons retrace <id>` to re-trace the icons that have a render
 * (face-aware 3D + flat), and this script with --flat-only to give the rest a flat
 * version built from their own layers.
 *
 * Re-running is safe: catalog entries keep their tags and `locked` flag; SVGs are
 * overwritten from exostudy except locked ones.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CATALOG, LIBRARY_SVG, RENDERS, flatPath } from '../src/paths.ts';

// exostudy list (apps/web/scripts/icons/<tsv>), its SVG folder (packages/brand/icons/<dir>),
// its renders folder, and the BetaIcons set it becomes.
const SETS = [
  { tsv: 'icons.tsv', dir: 'subject-icons-3d', renders: 'renders-3d', id: 'subjects', title: 'School Subjects', description: 'Maths, science, languages, arts and every other subject.' },
  { tsv: 'app.tsv', dir: 'app-icons-3d', renders: 'renders-app', id: 'school', title: 'School', description: 'Students, teachers, classes, attendance, fees and results.' },
  { tsv: 'site.tsv', dir: 'site-icons-3d', renders: 'renders-site', id: 'school-life', title: 'School Life', description: 'Sports, music, safety, admissions and campus life.' },
  { tsv: 'tours.tsv', dir: 'tour-icons-3d', renders: 'renders-tours', id: 'guides', title: 'Guides', description: 'Guided tours and everyday admin actions.' },
  { tsv: 'leaves.tsv', dir: 'leave-icons-3d', renders: 'renders-leaves', id: 'leave', title: 'Leave', description: 'Types of leave and time off.' },
  { tsv: 'certificates.tsv', dir: 'certificate-icons-3d', renders: 'renders-certificates', id: 'certificates', title: 'Certificates', description: 'Certificates, documents and ID cards.' },
  { tsv: 'website.tsv', dir: 'website-icons-3d', renders: 'renders-website', id: 'website', title: 'Website', description: 'Building and running a website.' },
  { tsv: 'hr.tsv', dir: 'hr-icons-3d', renders: 'renders-hr', id: 'hr', title: 'HR & Payroll', description: 'Staff, salaries and payroll.' },
  { tsv: 'library.tsv', dir: 'library-icons-3d', renders: 'renders-library', id: 'library', title: 'Library', description: 'Books, borrowing and returns.' },
  { tsv: 'vehicles.tsv', dir: 'vehicle-icons-3d', renders: 'renders-vehicles', id: 'vehicles', title: 'Vehicles', description: 'Buses, cars and other transport.' },
  { tsv: 'announcements.tsv', dir: 'announcement-icons-3d', renders: 'renders-announcements', id: 'announcements', title: 'Announcements', description: 'Who an announcement is for.' },
  { tsv: 'events.tsv', dir: 'event-icons-3d', renders: 'renders-events', id: 'events', title: 'Events', description: 'Types of events and occasions.' },
  { tsv: 'gatepass.tsv', dir: 'gatepass-icons-3d', renders: 'renders-gatepass', id: 'gate-pass', title: 'Gate Pass', description: 'Visitors, pick-ups and passes.' },
  { tsv: 'assistant.tsv', dir: 'assistant-icons-3d', renders: 'renders-assistant', id: 'assistant', title: 'AI Assistant', description: 'An AI helper and what it can do.' },
  { tsv: 'notifications.tsv', dir: 'notification-icons-3d', renders: 'renders-notifications', id: 'notifications', title: 'Notifications', description: 'Kinds of notifications.' },
  { tsv: 'activity.tsv', dir: 'activity-icons-3d', renders: 'renders-activity', id: 'activity', title: 'Activity', description: 'Recent activity in a dashboard.' },
  { tsv: 'articles.tsv', dir: 'article-icons-3d', renders: 'renders-articles', id: 'articles', title: 'Articles', description: 'News and articles.' },
  { tsv: 'places.tsv', dir: 'place-icons-3d', renders: 'renders-places-3d', id: 'places', title: 'Places', description: 'Buildings and places.' },
];

// exostudy's tracer falls back to its lime green when --icon-secondary isn't set; ours to orange.
const normalise = (svg: string) => svg.replace(/var\(--icon-secondary, #[0-9A-Fa-f]{6}\)/g, 'var(--icon-secondary, #FF8A00)');

/** Flat two-tone from a 3D SVG's own layers: the solid fills, plus its dark faces as one flat shade.
 *  Same result as `trace_3d.py --flat`, for icons whose render wasn't kept. */
export function flatFromSvg(svg: string): string {
  const paths = [...svg.matchAll(/<path [^>]*\/>/g)].map((m) => m[0]);
  const keep = paths.flatMap((p) => {
    if (/--icon-(primary|secondary)/.test(p) && !p.includes('fill-opacity')) return [p]; // base, primary
    if (p.includes('fill="#000"')) return [p.replace(/fill-opacity="[^"]*"/, 'fill-opacity="0.18"')]; // dark
    return []; // shadow, light
  });
  return svg.replace(/<g id="i">.*<\/g>/s, `<g id="i">${keep.join('')}</g>`);
}

const [root, flag] = process.argv.slice(2);
if (!root || !existsSync(join(root, 'packages/brand/icons'))) {
  console.error('usage: node tools/generator/scripts/import-exostudy.ts /path/to/exostudy [--flat-only]');
  process.exit(1);
}
const LISTS = join(root, 'apps/web/scripts/icons');
const ICONS = join(root, 'packages/brand/icons');

for (const set of SETS) {
  const keys = readFileSync(join(LISTS, set.tsv), 'utf8')
    .split('\n')
    .map((l) => l.split('\t'))
    .filter(([k, s]) => k?.trim() && s?.trim())
    .map(([k, s]) => ({ key: k!.trim(), subject: s!.trim() }));
  const svgDir = join(LIBRARY_SVG, set.id);

  if (flag === '--flat-only') {
    let made = 0;
    for (const { key } of keys) {
      const svg = join(svgDir, `${key}.svg`);
      if (existsSync(svg) && !existsSync(flatPath(svg))) {
        writeFileSync(flatPath(svg), flatFromSvg(readFileSync(svg, 'utf8')));
        made++;
      }
    }
    if (made) console.log(`  ${set.id}: ${made} flat versions from the SVG layers`);
    continue;
  }

  // Catalog: keep tags and locks someone already added.
  const file = join(CATALOG, `${set.id}.json`);
  const old = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as { icons: { key: string; tags?: string[]; locked?: boolean }[] }) : null;
  const prev = new Map(old?.icons.map((i) => [i.key, i]) ?? []);
  const icons = keys.map(({ key, subject }) => ({
    key,
    subject,
    tags: prev.get(key)?.tags ?? key.split('-'),
    ...(prev.get(key)?.locked ? { locked: true } : {}),
  }));
  writeFileSync(
    file,
    `{\n  "$schema": "./_schema.json",\n  "title": ${JSON.stringify(set.title)},\n  "description": ${JSON.stringify(set.description)},\n  "style": "3d",\n  "icons": [\n${icons.map((i) => `    ${JSON.stringify(i)}`).join(',\n')}\n  ]\n}\n`,
  );

  let svgs = 0;
  let renders = 0;
  mkdirSync(svgDir, { recursive: true });
  for (const { key } of keys) {
    const src = join(ICONS, set.dir, `${key}.svg`);
    if (existsSync(src) && !prev.get(key)?.locked) {
      writeFileSync(join(svgDir, `${key}.svg`), normalise(readFileSync(src, 'utf8')));
      svgs++;
    }
    const png = join(LISTS, set.renders, `${key}.png`);
    if (existsSync(png)) {
      mkdirSync(join(RENDERS, set.id), { recursive: true });
      copyFileSync(png, join(RENDERS, set.id, `${key}.png`));
      renders++;
    }
  }
  const missing = keys.length - svgs;
  console.log(`  ${set.id.padEnd(14)} ${keys.length} icons, ${svgs} SVGs, ${renders} renders${missing ? `, ${missing} with no SVG yet` : ''}`);
}

if (!flag) {
  const unused = readdirSync(ICONS).filter((d) => !SETS.some((s) => s.dir === d));
  console.log(`\nNot imported: ${unused.join(', ')} (files = our own Files set; subject-icons = the old flat style)`);
  console.log('Next: pnpm icons retrace <set> for sets with renders, then rerun with --flat-only.');
}

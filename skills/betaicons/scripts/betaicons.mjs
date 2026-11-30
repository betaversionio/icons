#!/usr/bin/env node
/**
 * Find and fetch BetaIcons (https://betaversionio.github.io/icons/). No dependencies; Node 18+.
 *
 *   node betaicons.mjs search <words…> [--limit 12] [--set <category>]
 *   node betaicons.mjs get <set/key> [--flat] [--primary #7C3AED --secondary #10B981] [--out icon.svg]
 *   node betaicons.mjs sets
 *
 * search: ranked matches with id, name, React component and tags.
 * get:    the SVG. Without colours it keeps the CSS variables (--icon-primary / --icon-secondary)
 *         so the page can recolour it; with --primary/--secondary the colours are baked in.
 */
const SITE = (process.env.BETAICONS_SITE ?? 'https://betaversionio.github.io/icons').replace(/\/$/, '');
const CDN = 'https://cdn.jsdelivr.net/gh/betaversionio/icons@main/packages/library/svg';

const argv = process.argv.slice(2);
const flag = (name) => {
  const i = argv.indexOf(`--${name}`);
  if (i === -1) return undefined;
  const v = argv[i + 1];
  argv.splice(i, v && !v.startsWith('--') ? 2 : 1);
  return v && !v.startsWith('--') ? v : true;
};

async function text(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

/** Parses llms-full.txt: "## Title (`set`)" headings and
 *  "- `set/key` — Name — <Component /> — tags — shows: description" lines (description optional). */
async function index() {
  const body = await text(`${SITE}/llms-full.txt`);
  const icons = [];
  const sets = [];
  let set = null;
  for (const line of body.split('\n')) {
    const h = line.match(/^## (.+) \(`([^`]+)`\)$/);
    if (h) {
      set = { id: h[2], title: h[1], count: 0 };
      sets.push(set);
      continue;
    }
    const m = line.match(/^- `([^`]+)` — (.+?) — <(\w+) \/>(.*)$/);
    if (m) {
      const shows = m[4].match(/ — shows: (.*)$/)?.[1] ?? '';
      const tags = m[4].replace(/ — shows: .*$/, '').replace(/^ — /, '');
      icons.push({ id: m[1], name: m[2], component: m[3], tags: tags ? tags.split(', ') : [], shows, set: m[1].split('/')[0] });
      if (set) set.count++;
    }
  }
  if (!icons.length) throw new Error('could not read the icon index');
  return { icons, sets };
}

function score(icon, words) {
  let s = 0;
  const key = icon.id.split('/')[1];
  for (const w of words) {
    if (key === w || icon.name.toLowerCase() === w) s += 10;
    else if (key.split('-').includes(w)) s += 6;
    else if (icon.tags.some((t) => t.toLowerCase() === w)) s += 5;
    else if (icon.shows.toLowerCase().split(/[^a-z0-9]+/).some((d) => d === w || d === `${w}s`)) s += 3;
    else if (icon.id.includes(w) || icon.tags.some((t) => t.toLowerCase().includes(w))) s += 2;
    else return 0; // every word must match something
  }
  return s;
}

async function main() {
  const cmd = argv.shift();
  if (cmd === 'sets') {
    const { sets } = await index();
    for (const s of sets) console.log(`${s.id.padEnd(16)} ${String(s.count).padStart(3)}  ${s.title}`);
    return;
  }
  if (cmd === 'search') {
    const limit = Number(flag('limit') ?? 12);
    const only = flag('set');
    const words = argv.map((w) => w.toLowerCase()).filter(Boolean);
    if (!words.length) throw new Error('usage: search <words…>');
    const { icons } = await index();
    const hits = icons
      .filter((i) => !only || i.set === only)
      .map((i) => ({ i, s: score(i, words) }))
      .filter((h) => h.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, limit);
    if (!hits.length) return console.log(`No icons match "${words.join(' ')}". Try fewer or broader words, or: sets`);
    for (const { i } of hits) console.log(`${i.id.padEnd(28)} <${i.component} />  ${i.tags.slice(0, 4).join(', ')}${i.shows ? `  · ${i.shows}` : ''}`);
    console.log(`\nSVG: ${CDN}/<id>.svg (flat: <id>.flat.svg) · React: import { <Component> } from '@betaversion/icons-react'`);
    return;
  }
  if (cmd === 'get') {
    const flat = flag('flat');
    const primary = flag('primary');
    const secondary = flag('secondary');
    const out = flag('out');
    const id = argv[0];
    if (!id || !/^[a-z0-9-]+\/[a-z0-9-]+$/.test(id)) throw new Error('usage: get <set/key> [--flat] [--primary #hex --secondary #hex] [--out file.svg]');
    let svg = await text(`${CDN}/${id}${flat ? '.flat' : ''}.svg`);
    if (primary) svg = svg.replace(/var\(--icon-primary,\s*[^)]*\)/g, primary);
    if (secondary) svg = svg.replace(/var\(--icon-secondary,\s*[^)]*\)/g, secondary);
    if (out) {
      const { writeFileSync, mkdirSync } = await import('node:fs');
      const { dirname } = await import('node:path');
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, svg);
      console.log(`✔ ${id}${flat ? ' (flat)' : ''} → ${out}`);
    } else process.stdout.write(svg);
    return;
  }
  throw new Error('commands: search <words…> | get <set/key> | sets');
}

main().catch((e) => {
  console.error(`✖ ${e.message}`);
  process.exit(1);
});

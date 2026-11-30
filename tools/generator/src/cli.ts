/**
 * pnpm icons <command> — see CLAUDE.md for the workflow.
 *
 *   list                              sets, icon counts, what's missing
 *   doctor                            check mflux and uv are installed
 *   new <set> --title "…" [--style 3d|flat]
 *   gen <set|all> [keys…] [--variants N] [--seed N] [--force]
 *   review                            rebuild .cache/variants/review.html
 *   pick <set> <key> <seed>           keep one variant
 *   retrace <set|all> [keys…]         re-trace kept renders (after tracer changes)
 *   clean                             drop unpicked variants
 *   sheet <set|set/key>… [--drafts]   contact sheet PNG to review icons (or pending drafts)
 *   image "<prompt>" [--size 1024x576] [--count N] [--seed N] [--out file.png]
 *                                     any image with the same local model (no icon style, no tracing)
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { loadAll, loadSet, setIds, type CatalogSet } from './catalog.ts';
import { CACHE, CATALOG, IMAGES, PYTHON, ROOT, VARIANTS, flatPath, renderPath, svgPath, variantDir } from './paths.ts';
import { missingTools, renderBatch, trace, traceAll, type RenderJob } from './pipeline.ts';
import { writeReview } from './review.ts';
import { STYLE_NAMES, type StyleName } from './styles.ts';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    variants: { type: 'string', short: 'v' },
    seed: { type: 'string', short: 's' },
    force: { type: 'boolean', short: 'f' },
    title: { type: 'string' },
    style: { type: 'string' },
    size: { type: 'string' },
    count: { type: 'string', short: 'n' },
    out: { type: 'string', short: 'o' },
    drafts: { type: 'boolean' },
  },
});
const [command, ...args] = positionals;

const DEFAULT_SEED = 11;
/** Seeds far apart give visibly different drafts. */
const seedsFrom = (start: number, n: number) => Array.from({ length: n }, (_, i) => start + i * 101);

function fail(message: string): never {
  console.error(`✖ ${message}`);
  process.exit(1);
}

function requireTools() {
  const missing = missingTools();
  if (missing.length) fail(`missing tools:\n  ${missing.join('\n  ')}`);
}

function selectSets(id: string | undefined): CatalogSet[] {
  if (!id) fail('which set? (a name from catalog/, or "all")');
  if (id === 'all') return loadAll();
  if (!setIds().includes(id)) fail(`no catalog/${id}.json (sets: ${setIds().join(', ')})`);
  return [loadSet(id)];
}

function selectIcons(set: CatalogSet, keys: string[]) {
  const unknown = keys.filter((k) => !set.icons.some((i) => i.key === k));
  if (unknown.length) fail(`${set.id} has no ${unknown.join(', ')}`);
  return keys.length ? set.icons.filter((i) => keys.includes(i.key)) : set.icons;
}

const seconds = (start: number) => `${((performance.now() - start) / 1000).toFixed(0)}s`;

const commands: Record<string, () => void | Promise<void>> = {
  list() {
    for (const set of loadAll()) {
      const missing = set.icons.filter((i) => !existsSync(svgPath(set.id, i.key))).map((i) => i.key);
      const done = set.icons.length - missing.length;
      console.log(`${set.id.padEnd(16)} ${set.style.padEnd(5)} ${String(done).padStart(3)}/${set.icons.length}  ${set.title}`);
      if (missing.length) console.log(`${' '.repeat(23)}missing: ${missing.join(', ')}`);
    }
  },

  doctor() {
    const missing = missingTools();
    if (missing.length) fail(`missing tools:\n  ${missing.join('\n  ')}`);
    loadAll(); // validates every catalog file
    console.log('✔ mflux and uv found; catalog is valid. The model downloads on the first render (~6 GB).');
  },

  new() {
    const id = args[0];
    if (!id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) fail('usage: pnpm icons new <kebab-case-set> --title "Title" [--style 3d|flat]');
    const file = join(CATALOG, `${id}.json`);
    if (existsSync(file)) fail(`catalog/${id}.json already exists`);
    const style = (values.style ?? '3d') as StyleName;
    if (!STYLE_NAMES.includes(style)) fail(`--style must be one of ${STYLE_NAMES.join(', ')}`);
    const set = {
      $schema: './_schema.json',
      title: values.title ?? id,
      description: '',
      style,
      icons: [{ key: 'example', subject: 'a short description of two or three concrete objects', tags: [] }],
    };
    writeFileSync(file, `${JSON.stringify(set, null, 2)}\n`);
    console.log(`✔ catalog/${id}.json — add icons, then: pnpm icons gen ${id} --variants 4`);
  },

  async gen() {
    requireTools();
    const [setId, ...keys] = args;
    const variants = Math.max(1, Number(values.variants ?? 1));
    const seed = Number(values.seed ?? DEFAULT_SEED);
    // Collect every render first: they all run in one process with one model load.
    const work: { label: string; style: StyleName; jobs: (RenderJob & { svg: string })[] }[] = [];
    for (const set of selectSets(setId)) {
      // Explicit keys or --force regenerate; otherwise only icons without an SVG.
      const icons = selectIcons(set, keys).filter((i) => keys.length || values.force || !existsSync(svgPath(set.id, i.key)));
      for (const icon of icons) {
        const base = { style: set.style, subject: icon.subject };
        const jobs =
          variants === 1
            ? [{ ...base, seed, out: renderPath(set.id, icon.key), svg: svgPath(set.id, icon.key) }]
            : seedsFrom(seed, variants).map((s) => {
                const dir = variantDir(set.id, icon.key);
                return { ...base, seed: s, out: join(dir, `${s}.png`), svg: join(dir, `${s}.svg`) };
              });
        work.push({ label: `${set.id}/${icon.key}`, style: set.style, jobs });
      }
    }
    if (!work.length) return console.log('Nothing to do: every icon has an SVG (name keys or pass --force to redo).');

    const t = performance.now();
    const all = work.flatMap((w) => w.jobs);
    console.log(`Rendering ${all.length} image${all.length === 1 ? '' : 's'} for ${work.length} icon${work.length === 1 ? '' : 's'} (one model load)…`);
    renderBatch(all);
    const notes = await traceAll(all.map((j) => ({ style: j.style!, png: j.out, svg: j.svg })));
    let at = 0;
    for (const w of work) {
      console.log(`→ ${w.label}${variants === 1 ? ` ${notes[at]}` : `: ${variants} variants`}`);
      at += w.jobs.length;
    }
    console.log(`✔ ${work.length} icons in ${seconds(t)} (${(((performance.now() - t) / 1000) / all.length).toFixed(1)} s per image incl. tracing)`);
    if (variants > 1) console.log(`\nReview: open ${writeReview()}`);
    else console.log('Check them on the site (pnpm dev); re-roll a bad one with: pnpm icons gen <set> <key> --variants 3 --seed 500');
  },

  review() {
    const file = writeReview();
    console.log(file ? `open ${file}` : 'No variants waiting for review.');
  },

  pick() {
    const [setId, key, seed] = args;
    if (!setId || !key || !seed) fail('usage: pnpm icons pick <set> <key> <seed>');
    const dir = variantDir(setId, key);
    if (!existsSync(join(dir, `${seed}.svg`))) fail(`no variant ${seed} for ${setId}/${key}`);
    mkdirSync(join(renderPath(setId, key), '..'), { recursive: true });
    mkdirSync(join(svgPath(setId, key), '..'), { recursive: true });
    copyFileSync(join(dir, `${seed}.png`), renderPath(setId, key));
    copyFileSync(join(dir, `${seed}.svg`), svgPath(setId, key));
    if (existsSync(join(dir, `${seed}.flat.svg`))) copyFileSync(join(dir, `${seed}.flat.svg`), flatPath(svgPath(setId, key)));
    rmSync(dir, { recursive: true });
    writeReview();
    console.log(`✔ kept ${setId}/${key} (seed ${seed})`);
  },

  retrace() {
    const [setId, ...keys] = args;
    for (const set of selectSets(setId)) {
      for (const icon of selectIcons(set, keys)) {
        if (icon.locked) {
          console.log(`  skip ${set.id}/${icon.key}: locked in the catalog`);
          continue;
        }
        const png = renderPath(set.id, icon.key);
        if (!existsSync(png)) {
          console.log(`  skip ${set.id}/${icon.key}: no kept render in renders/`);
          continue;
        }
        console.log(`→ ${set.id}/${icon.key} ${trace(set.style, png, svgPath(set.id, icon.key))}`);
      }
    }
  },

  /** A PNG to review icons by eye: render | 3D | flat (second palette). --drafts: pending drafts per seed. */
  sheet() {
    if (!args.length) fail('usage: pnpm icons sheet <set|set/key>… [--drafts]');
    const name = `${values.drafts ? 'drafts-' : ''}${args.join('_').replace(/[^a-z0-9_-]+/gi, '-')}`.slice(0, 80);
    const out = join(CACHE, 'sheets', `${name}.png`);
    const res = spawnSync(
      'uv',
      ['run', '--quiet', '--no-project', join(PYTHON, 'contact_sheet.py'), ROOT, out, ...(values.drafts ? ['--drafts'] : []), ...args],
      { encoding: 'utf8' },
    );
    if (res.status !== 0) fail(res.stderr.trim() || 'contact sheet failed');
    console.log(`✔ ${out}`);
  },

  /** Any image from a prompt, with the same local model: illustrations, hero images, backgrounds… */
  image() {
    requireTools();
    const prompt = args.join(' ').trim();
    if (!prompt) fail('usage: pnpm icons image "<prompt>" [--size 1024x576] [--count N] [--seed N] [--out file.png]');
    // The model works in 16 px steps; clamp to what fits comfortably in memory on a laptop.
    const [w, h] = (values.size ?? '1024x1024').split('x').map((n) => Math.min(2048, Math.max(256, Math.round(Number(n) / 16) * 16)));
    if (!w || !h) fail('--size must look like 1024x576');
    const count = Math.max(1, Math.min(20, Number(values.count ?? 1)));
    const seed = Number(values.seed ?? Math.floor(Math.random() * 100_000));
    const stem = prompt.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'image';
    const outFor = (s: number) =>
      values.out ? (count === 1 ? values.out : values.out.replace(/(\.png)?$/, `-${s}.png`)) : join(IMAGES, `${stem}-${s}.png`);
    const jobs = seedsFrom(seed, count).map((s) => ({ prompt, seed: s, out: outFor(s), width: w, height: h }));
    const t = performance.now();
    console.log(`Rendering ${count} image${count === 1 ? '' : 's'} at ${w}×${h}…`);
    renderBatch(jobs);
    for (const j of jobs) console.log(`→ ${j.out}`);
    console.log(`✔ ${count} in ${seconds(t)} (re-run a favourite with --seed ${jobs[0]!.seed}${count > 1 ? ', etc.' : ''})`);
  },

  clean() {
    if (existsSync(VARIANTS)) rmSync(VARIANTS, { recursive: true });
    console.log('✔ dropped unpicked variants');
  },
};

const run = command ? commands[command] : undefined;
if (!run) {
  fail(`usage: pnpm icons <${Object.keys(commands).join('|')}> (see tools/generator/src/cli.ts)`);
}
// Commands may be async (gen); errors from either kind end up here.
Promise.resolve()
  .then(() => run())
  .catch((e: unknown) => fail((e as Error).message));

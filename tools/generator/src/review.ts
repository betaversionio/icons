import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { VARIANTS } from './paths.ts';

/**
 * .cache/variants/review.html: every pending icon's variants side by side,
 * in two colour schemes (plus the flat version), with the command that keeps each one.
 */
export function writeReview(): string | null {
  if (!existsSync(VARIANTS)) return null;
  const rows: string[] = [];
  for (const set of readdirSync(VARIANTS).filter((f) => !f.endsWith('.html')).sort()) {
    for (const key of readdirSync(join(VARIANTS, set)).sort()) {
      const dir = join(VARIANTS, set, key);
      const seeds = readdirSync(dir)
        .filter((f) => f.endsWith('.svg') && !f.endsWith('.flat.svg'))
        .map((f) => f.replace('.svg', ''))
        .sort((a, b) => +a - +b);
      if (!seeds.length) continue;
      const cells = seeds
        .map((seed) => {
          const svg = readFileSync(join(dir, `${seed}.svg`), 'utf8');
          const flat = existsSync(join(dir, `${seed}.flat.svg`)) ? `<div class="a">${readFileSync(join(dir, `${seed}.flat.svg`), 'utf8')}</div>` : '';
          return `<figure><div class="a">${svg}</div><div class="b">${svg}</div>${flat}<figcaption><code>pnpm icons pick ${set} ${key} ${seed}</code></figcaption></figure>`;
        })
        .join('');
      rows.push(`<section><h2>${set} / ${key}</h2><div class="row">${cells}</div></section>`);
    }
  }
  if (!rows.length) return null;
  const out = join(VARIANTS, 'review.html');
  writeFileSync(
    out,
    `<!doctype html><meta charset="utf-8"><title>Icon review</title><style>
body{font:14px system-ui;margin:24px;background:#f6f6f7;color:#111}h2{font-size:15px;margin:24px 0 8px}
.row{display:flex;flex-wrap:wrap;gap:12px}figure{margin:0;background:#fff;border-radius:12px;padding:10px;box-shadow:0 1px 3px #0001}
figure>div{display:inline-block;width:120px;height:120px}svg{width:100%;height:100%}
.a{--icon-primary:#2E6DFF;--icon-secondary:#FF8A00}.b{--icon-primary:#7C3AED;--icon-secondary:#10B981;background:#111;border-radius:8px}
figcaption{margin-top:6px}code{font-size:11px;user-select:all;cursor:pointer}</style>
<h1>Pick a variant per icon</h1><p>Click a command to select it, then run it. Unpicked variants stay here until you run <code>pnpm icons clean</code>.</p>${rows.join('')}`,
  );
  return out;
}

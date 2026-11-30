import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { promisify } from 'node:util';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { PYTHON, flatPath } from './paths.ts';
import { STYLES, type StyleName } from './styles.ts';

export const MODEL = process.env.ICONS_MODEL ?? 'filipstrand/Z-Image-Turbo-mflux-4bit';
const MFLUX = 'mflux-generate-z-image-turbo';

export const promptFor = (style: StyleName, subject: string) => STYLES[style].prompt.replaceAll('SUBJECT', subject);

/** An icon (a subject drawn in a style's prompt) or, with `prompt`, any image as-is. */
export type RenderJob = { seed: number; out: string; width?: number; height?: number } & (
  | { style: StyleName; subject: string; prompt?: undefined }
  | { prompt: string; style?: undefined; subject?: undefined }
);

const jobPrompt = (j: RenderJob) => j.prompt ?? promptFor(j.style!, j.subject!);

/** The Python interpreter mflux is installed into (from its CLI's shebang line). */
function mfluxPython(): string {
  const cli = spawnSync('which', [MFLUX], { encoding: 'utf8' }).stdout.trim();
  const shebang = readFileSync(cli, 'utf8').split('\n')[0] ?? '';
  if (!shebang.startsWith('#!')) throw new Error(`can't find mflux's python in ${cli}`);
  return shebang.slice(2).trim();
}

/**
 * Draws renders (512×512 icons, or any size for images) with the local model, all in one process: the model
 * (~6 GB) loads once instead of once per image as with the mflux CLI.
 * ~10 s per image on an M-series Mac, plus one load.
 */
export function renderBatch(jobs: RenderJob[]): void {
  if (!jobs.length) return;
  const dir = mkdtempSync(join(tmpdir(), 'icons-render-'));
  try {
    const spec = join(dir, 'jobs.json');
    writeFileSync(
      spec,
      JSON.stringify({
        model: MODEL,
        steps: 8,
        size: 512,
        jobs: jobs.map((j) => ({ prompt: jobPrompt(j), seed: j.seed, out: j.out, width: j.width ?? 512, height: j.height ?? 512 })),
      }),
    );
    for (const j of jobs) mkdirSync(dirname(j.out), { recursive: true });
    const res = spawnSync(mfluxPython(), [join(PYTHON, 'render_batch.py'), spec], { stdio: ['ignore', 'inherit', 'pipe'], encoding: 'utf8' });
    if (res.status !== 0) throw new Error(`render failed:\n${res.stderr?.slice(-2000) ?? res.error?.message}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** One render (same as a batch of one). */
export const render = (style: StyleName, subject: string, seed: number, out: string) => renderBatch([{ style, subject, seed, out }]);

/** Render → layered two-colour SVG (uv installs the tracer's deps on first run).
 *  3D icons also get their flat version from the same render (<key>.flat.svg). */
export function trace(style: StyleName, png: string, svg: string): string {
  mkdirSync(dirname(svg), { recursive: true });
  const flat = style === '3d' ? ['--flat', flatPath(svg)] : [];
  return execFileSync('uv', ['run', '--quiet', '--no-project', join(PYTHON, STYLES[style].tracer), png, svg, ...flat], { encoding: 'utf8' }).trim();
}

const traceArgs = (style: StyleName, png: string, svg: string) => {
  mkdirSync(dirname(svg), { recursive: true });
  const flat = style === '3d' ? ['--flat', flatPath(svg)] : [];
  return ['run', '--quiet', '--no-project', join(PYTHON, STYLES[style].tracer), png, svg, ...flat];
};

/** Traces many renders at once (tracing is CPU work, ~1-2 s each, mostly Python start-up). */
export async function traceAll(items: { style: StyleName; png: string; svg: string }[]): Promise<string[]> {
  const run = promisify(execFile);
  const out: string[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      const { style, png, svg } = items[i]!;
      out[i] = (await run('uv', traceArgs(style, png, svg), { encoding: 'utf8' })).stdout.trim();
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(6, availableParallelism() - 2)) }, worker));
  return out;
}

/** Which required tools are missing (empty when ready). */
export function missingTools(): string[] {
  const has = (cmd: string) => spawnSync('which', [cmd]).status === 0;
  const missing: string[] = [];
  if (!has(MFLUX)) missing.push(`${MFLUX} — install mflux: uv tool install mflux (Apple Silicon only)`);
  if (!has('uv')) missing.push('uv — brew install uv');
  return missing;
}

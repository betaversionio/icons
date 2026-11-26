import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CATALOG } from './paths.ts';
import { STYLE_NAMES, type StyleName } from './styles.ts';

export interface CatalogIcon {
  /** kebab-case, unique in its set; the SVG's file name. */
  key: string;
  /** What to draw: a few concrete objects, no words or colours. */
  subject: string;
  /** Search words beyond the key itself. */
  tags?: string[];
  /** Keep the current SVG: retrace skips it (e.g. the tracer loses detail on this render). */
  locked?: boolean;
}

export interface CatalogSet {
  id: string;
  title: string;
  description?: string;
  style: StyleName;
  icons: CatalogIcon[];
}

const KEY = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** One set from catalog/<id>.json, validated. */
export function loadSet(id: string): CatalogSet {
  const raw = JSON.parse(readFileSync(join(CATALOG, `${id}.json`), 'utf8')) as Omit<CatalogSet, 'id'>;
  const set: CatalogSet = { id, ...raw };
  const problems: string[] = [];
  if (!KEY.test(id)) problems.push(`set id "${id}" must be kebab-case`);
  if (!set.title) problems.push('missing "title"');
  if (!STYLE_NAMES.includes(set.style)) problems.push(`"style" must be one of ${STYLE_NAMES.join(', ')}`);
  const seen = new Set<string>();
  for (const icon of set.icons ?? []) {
    if (!KEY.test(icon.key)) problems.push(`key "${icon.key}" must be kebab-case`);
    if (seen.has(icon.key)) problems.push(`duplicate key "${icon.key}"`);
    if (!icon.subject?.trim()) problems.push(`"${icon.key}" has no subject`);
    seen.add(icon.key);
  }
  if (problems.length) throw new Error(`catalog/${id}.json:\n  - ${problems.join('\n  - ')}`);
  return set;
}

export function setIds(): string[] {
  return readdirSync(CATALOG)
    .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
    .map((f) => f.replace(/\.json$/, ''))
    .sort();
}

export const loadAll = () => setIds().map(loadSet);

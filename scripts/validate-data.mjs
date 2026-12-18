#!/usr/bin/env node
// Validates every data/*.json file: format, unique ids, known categories,
// coordinates inside the map. No dependencies. Usage: node scripts/validate-data.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');

// Read map size and categories from the app so the two never drift apart
const num = name => Number((html.match(new RegExp(`\\b${name}=(\\d+)`)) || [])[1]);
const MW = num('MW'), MH = num('MH');
const catsSrc = (html.match(/const cats=\[([\s\S]*?)\n\];/) || [])[1] || '';
const allKeys = [...catsSrc.matchAll(/\{k:'(\w+)'/g)].map(m => m[1]);
// "place" pins are built into the app; "mine" is for players' own markers
const KEYS = allKeys.filter(k => k !== 'place' && k !== 'mine');
if (!MW || !MH || !KEYS.length) {
  console.error('Could not read MW, MH or the category list from index.html');
  process.exit(2);
}

const FIELDS = new Set(['id', 'k', 'x', 'y', 't', 'd', 'set']);
const ID = /^d-[a-z0-9][a-z0-9-]{0,62}$/;
const errors = [], warnings = [], seen = new Map(), byCat = {};

const dataDir = join(root, 'data');
const files = readdirSync(dataDir).filter(f => f.endsWith('.json')).sort();
for (const f of files) {
  let arr;
  try { arr = JSON.parse(readFileSync(join(dataDir, f), 'utf8')); }
  catch (e) { errors.push(`${f}: not valid JSON (${e.message})`); continue; }
  if (!Array.isArray(arr)) { errors.push(`${f}: must be an array of markers`); continue; }

  arr.forEach((o, i) => {
    const at = `${f}[${i}]${o && typeof o.id === 'string' ? ` (${o.id})` : ''}`;
    const err = m => errors.push(`${at}: ${m}`);
    if (!o || typeof o !== 'object' || Array.isArray(o)) return err('must be an object');

    for (const key of Object.keys(o)) if (!FIELDS.has(key)) err(`unknown field "${key}"`);

    if (typeof o.id !== 'string' || !ID.test(o.id)) err('id must look like "d-card-001" (lowercase letters, digits, dashes, starts with d-)');
    else if (seen.has(o.id)) err(`duplicate id, also in ${seen.get(o.id)}`);
    else seen.set(o.id, at);

    if (!KEYS.includes(o.k)) err(`k must be one of: ${KEYS.join(', ')}`);

    for (const [c, max] of [['x', MW], ['y', MH]]) {
      if (!Number.isInteger(o[c])) err(`${c} must be a whole number`);
      else if (o[c] < 0 || o[c] > max) err(`${c}=${o[c]} is outside the map (0–${max})`);
    }

    if (typeof o.t !== 'string' || !o.t.trim()) err('t (title) is required');
    else if (o.t.length > 80) err(`t is ${o.t.length} characters (max 80)`);
    if (o.d !== undefined && (typeof o.d !== 'string' || o.d.length > 500)) err('d must be text of at most 500 characters');
    if (o.set !== undefined && (typeof o.set !== 'string' || !o.set.trim() || o.set.length > 60)) err('set must be text of at most 60 characters');

    if (KEYS.includes(o.k) && Number.isInteger(o.x) && Number.isInteger(o.y)) {
      // Grid of 8 px cells per category: only neighbouring cells are compared
      const grid = (byCat[o.k] ||= new Map()), cx = Math.floor(o.x / 8), cy = Math.floor(o.y / 8);
      let dup = null;
      for (let i = -1; i <= 1 && !dup; i++) for (let j = -1; j <= 1 && !dup; j++) dup = (grid.get(`${cx + i},${cy + j}`) || []).find(p => Math.hypot(p.x - o.x, p.y - o.y) < 8);
      if (dup && o.k !== 'spawn') warnings.push(`${at}: within 8 px of ${dup.at} in the same category. Duplicate?`);
      const key = `${cx},${cy}`; if (!grid.has(key)) grid.set(key, []); grid.get(key).push({ x: o.x, y: o.y, at });
    }
  });
}

for (const w of warnings) console.log(`warning  ${w}`);
for (const e of errors) console.log(`error    ${e}`);
console.log(`\n${files.length} file(s), ${seen.size} marker(s), ${errors.length} error(s), ${warnings.length} warning(s)`);
if (process.env.GITHUB_ACTIONS) {
  for (const w of warnings) console.log(`::warning::${w}`);
  for (const e of errors) console.log(`::error::${e}`);
}
process.exit(errors.length ? 1 : 0);

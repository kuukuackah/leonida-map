#!/usr/bin/env node
// Imports locations from Open GTA 6 Map (https://github.com/fbritoferreira/gta6), licensed CC BY 4.0,
// into data/open-gta6-map.json in this site's marker format. Re-run to pick up their updates:
//   node scripts/import-open-gta6-map.mjs
// Changes made (CC BY asks us to say so): positions converted to this map's pixels, categories renamed or
// merged, names and descriptions shortened to fit, places already on this map left out, screenshots left out.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://gta6.fbritoferreira.com/data';
const MW = 5869, MH = 8192;

// Their map units (1024-unit square) -> our zoom-4 pixels. Affine fit on the 25 highway shields printed on
// Rockstar's map (their data/routes.json against the shields measured on the half-size map image, x2): median error 7 px.
const F = { X: [13.100971873976107, 0.00957639965879764, -2308.27605158792], Y: [0.02340792082139842, 13.072834509999453, -2296.662462241802] };
const toXY = (u, v) => [Math.round(F.X[0] * u + F.X[1] * v + F.X[2]), Math.round(F.Y[0] * u + F.Y[1] * v + F.Y[2])];

// Their kind -> our category key (same key unless listed)
// Some types get their own category here (their kind is too broad)
const TYPE = { 'Gas station': 'gas', 'EV charger': 'ev', 'ATM': 'atm', "Pay 'n' Spray": 'spray', 'Ammu-Nation': 'ammu', 'Mod shop': 'modshop',
  'Clothes shop': 'clothes', 'Shoe shop': 'clothes', 'Hair salon': 'hair', 'Tattoo parlour': 'tattoo', 'Police station': 'police', 'Hospital': 'hospital' };
const KIND = { underwater: 'under', meteorite: 'meteor', doubloon: 'coin', magazine: 'book', safehouse: 'safe', shop: 'store', store: 'stickup', safe: 'safebox', other: 'misc' };

const get = async f => { const r = await fetch(`${BASE}/${f}`); if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`); return r.json(); };
const [locations, places] = await Promise.all([get('locations.json'), get('places.json')]);

const html = readFileSync(join(root, 'index.html'), 'utf8');
const ours = new Set([...html.matchAll(/\{k:'(\w+)'/g)].map(m => m[1]));
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
// Names of this map's built-in places (PL and PL2 arrays in index.html)
const builtIn = new Set([...html.matchAll(/\['((?:[^'\\]|\\.)+)',\d+,\d+/g)].map(m => norm(m[1].replace(/\\'/g, "'"))));

const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
const out = [], skipped = { kind: {}, outside: 0, builtIn: 0, dupPlace: 0, badId: 0 };
const seenIds = new Set();

function add(o, isPlace) {
  const k = TYPE[o.type] || KIND[o.kind] || o.kind;
  if (!ours.has(k) || k === 'place' || k === 'mine') { skipped.kind[o.kind] = (skipped.kind[o.kind] || 0) + 1; return; }
  const [x, y] = toXY(o.x, o.y);
  if (x < 0 || y < 0 || x > MW || y > MH) { skipped.outside++; return; }
  const id = 'd-ofm-' + String(o.id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!/^d-[a-z0-9][a-z0-9-]{0,62}$/.test(id) || seenIds.has(id)) { skipped.badId++; return; }
  seenIds.add(id);
  const type = o.type && norm(o.type) !== norm(o.name) ? o.type : '';
  const extra = isPlace ? [o.area && `In ${o.area}`, o.real_life && `Real life: ${o.real_life}`].filter(Boolean).join('. ') : o.description;
  const d = clip([type, extra].filter(Boolean).join(' · '), 500);
  out.push({ id, k, x, y, t: clip(o.name || o.type || 'Location', 80), ...(d ? { d } : {}) });
}

// Cards come from GTAVIMap instead (import-gtavimap.mjs): its 482 are split into the 18 sets, ours had duplicates
const SKIP = new Set(['card']);
for (const o of locations) if (!SKIP.has(o.kind)) add(o, false);
const locByName = new Map();
for (const o of locations) { const n = norm(o.name); if (!locByName.has(n)) locByName.set(n, []); locByName.get(n).push(o); }
for (const p of places) {
  const n = norm(p.name);
  if (builtIn.has(n)) { skipped.builtIn++; continue; }
  if ((locByName.get(n) || []).some(o => Math.hypot(o.x - p.x, o.y - p.y) <= 1)) { skipped.dupPlace++; continue; }
  add(p, true);
}

out.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
writeFileSync(join(root, 'data', 'open-gta6-map.json'), '[\n' + out.map(o => JSON.stringify(o)).join(',\n') + '\n]\n');
const byK = {}; out.forEach(o => (byK[o.k] = (byK[o.k] || 0) + 1));
console.log(`Wrote ${out.length} markers to data/open-gta6-map.json`);
console.log(Object.entries(byK).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '));
console.log('Skipped:', JSON.stringify(skipped));

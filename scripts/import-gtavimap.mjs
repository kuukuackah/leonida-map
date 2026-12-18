#!/usr/bin/env node
// Imports locations from GTAVIMap by jeanropke (https://jeanropke.github.io/GTAVIMap/) into data/gtavimap.json.
// Its About page: "You may reuse the data collected by GTAVIMap, subject to the rights of the game's owners.
// Reusing or redistributing the site's original source code requires the author's permission."
// Only its published data files are read here; none of its code is used.
//   node scripts/import-gtavimap.mjs        (run after import-open-gta6-map.mjs)
// Changes made: positions converted from game coordinates to this map's pixels, categories merged into this
// map's categories, locations already in data/open-gta6-map.json left out (same category within 30 px),
// generic vehicle spawn points and screenshots left out, legendary animals shown at the centre of their range.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://jeanropke.github.io/GTAVIMap';
const MW = 5869, MH = 8192, NEAR = 30;

// Game coordinates -> Open GTA 6 Map units (their documented formula) -> our zoom-4 pixels (shield fit, see
// import-open-gta6-map.mjs). Checked against both datasets: shared cards/doubloons/flamingos land within 1-4 px.
const F = { X: [13.100971873976107, 0.00957639965879764, -2308.27605158792], Y: [0.02340792082139842, 13.072834509999453, -2296.662462241802] };
const toXY = (gx, gy) => { const u = (gx + 16384) / 32, v = (16384 - gy) / 32; return [Math.round(F.X[0] * u + F.X[1] * v + F.X[2]), Math.round(F.Y[0] * u + F.Y[1] * v + F.Y[2])]; };

// Their category key -> our category key. Anything not listed is skipped.
const CAT = {
  // collectibles
  native_doubloons: 'coin', native_meteorites: 'meteor', native_underwater_discoveries: 'under', native_reading_collectibles: 'book',
  native_style_magazines: 'book', native_tattoo_magazines: 'book', native_cocaine_flamingos: 'flamingo', native_scoop_containers: 'scoop',
  native_luxury_watches: 'watch', native_book_swaps: 'bookswap', native_1010_murals: 'mural', native_ahol_street_art: 'streetart',
  native_yellow_loot_boxes: 'loot', native_messages_in_bottles: 'bottle', native_kentons_treasures: 'treasure', native_unique_playlists: 'playlist',
  native_meditations: 'meditation', native_kenton_relics: 'relic', native_unique_weapons: 'weapon', native_wyman_cars: 'wyman',
  native_yellow_phone_boxes: 'payphone',
  native_waink_curiosities: 'waink', native_waink_landmarks: 'waink', native_waink_no_flusher_tags: 'waink', native_waink_peewees_billboards: 'waink', native_waink_sculptures: 'waink',
  // activities
  native_base_jumps: 'basejump', native_knife_flights: 'knife', native_stunt_jumps: 'stunt', native_under_bridges: 'bridge',
  challenge_helipads: 'challenge', challenge_skyscrapers: 'challenge', kirk_effigy: 'effigy', kitty_litter_labs: 'kittylab',
  native_world_basketball_hoops: 'hoop', native_world_pool_tables: 'arcade', native_minigolf_venues: 'arcade', native_world_arcade_machines: 'arcade',
  native_golf_courses: 'leisure', native_fishing_hotspots: 'fishing', native_region_shooting_ranges: 'range',
  animal_crackers: 'race', hit_n_run_vc: 'race', native_racing_venue_ambrosia_raceway: 'race', native_racing_venue_gellhorn_raceway: 'race',
  native_racing_venue_hamlet_boone_speedway: 'race', native_racing_venue_thrillbilly_mud_club: 'race', racing_challenges: 'race', racing_introductions: 'race',
  top_fun_drones: 'drone',
  // crime
  atm_towables: 'towatm', big_banks: 'bank', native_region_banks: 'bank', native_keypad_safes: 'safebox', native_region_payday_loans: 'payday',
  native_high_end_jewelry_stores: 'smash', native_low_end_jewelry_stores: 'smash', native_jewelry_stores_unclassified: 'smash', native_region_pawn_shops: 'smash',
  native_region_convenience_stores: 'stickup', native_region_fast_food: 'stickup', native_region_liquor_stores: 'stickup',
  contacts: 'contact', brian_dropoff: 'contact', donnie_dropoff: 'contact', dunk_dropoff: 'contact', tyrone_dropoff: 'contact', yasmani_dropoff: 'contact',
  moses_dropoff: 'contact', randy_dropoff: 'contact',
  criminals: 'gang', additional_illegal_operations: 'gang', native_operation_final_chapter: 'gang', native_operation_kingfishers: 'gang',
  native_operation_kolt_associates: 'gang', native_operation_la_polilla_negra: 'gang', native_operation_m7: 'gang', native_operation_ptt_youngin: 'gang',
  native_operation_san4san: 'gang', native_operation_the_guardia_brothers: 'gang',
  // places and services
  native_world_atms: 'atm', keypad_doors: 'door', native_region_clubs: 'food', native_region_gyms: 'leisure',
  native_gun_stores: 'ammu', native_hair_beauty: 'hair', native_shops: 'store',
  native_classified_casual_street: 'clothes', native_classified_footwear: 'clothes', native_classified_souvenir_swimwear: 'clothes', native_classified_sportswear: 'clothes',
  native_region_electronics: 'store', native_region_formal: 'clothes', native_region_souvenir_swimwear: 'clothes', native_region_thrift: 'clothes', native_tattoos: 'tattoo',
  native_region_bars: 'food', native_region_cafes_takeout: 'food', native_region_food_kiosks: 'food', native_region_juice_bars: 'food', native_region_street_food: 'food',
  ferry_terminals: 'transport', garages: 'transport', gas_stations: 'gas', native_mod_shops: 'modshop', native_region_car_washes: 'transport',
  native_region_electric_chargers: 'ev', native_world_bus_stops: 'transport', native_world_fuel_pumps: 'gas', purchasable_garages: 'transport',
  rental_vehicles: 'transport', train_stations: 'transport', native_pay_n_spray: 'spray',
  standout_vehicles: 'vehicle', moses_vehicles: 'vehicle', randy_vehicles: 'vehicle', native_vehicle_spawns: 'vehicle'
};
const GROUP = { collectible_cards: 'card', random_encounters: 'event', easter_eggs: 'easteregg', native_vehicle_unique: 'vehicle' };
// For these categories GTAVIMap's entries replace matching Open GTA 6 Map ones (exact names, variants and stories)
const SUPERSEDE = new Set(['weapon', 'vehicle']);
// Places where several points mean one spot (each fuel pump, each charger): keep one per 30 px
const ONE_PER_SPOT = new Set(['gas', 'ev', 'atm', 'transport', 'spray', 'ammu', 'modshop', 'clothes', 'hair', 'tattoo']);
const LEGENDARY = ['alligator_golf_course_legendary', 'alligator_legendary', 'bear_black_legendary', 'boar_legendary', 'coyote_legendary', 'crocodile_legendary', 'deer_legendary', 'fox_legendary', 'panther_legendary'];

const get = async p => { const r = await fetch(`${BASE}/${p}`); if (!r.ok) throw new Error(`${p}: HTTP ${r.status}`); return r.json(); };
const index = await get('data/datasets.json');
const files = index.datasets.filter(d => /native-/.test(d.path)).map(d => d.path);
const [en, ...sets] = await Promise.all([get('locales/en.json'), ...files.map(get)]);
const wild = await Promise.all(LEGENDARY.map(k => get(`data/gtavi/wildlife/${k}.json`)));

const html = readFileSync(join(root, 'index.html'), 'utf8');
const ours = new Set([...html.matchAll(/\{k:'(\w+)'/g)].map(m => m[1]));
const existing = JSON.parse(readFileSync(join(root, 'data', 'open-gta6-map.json'), 'utf8'));
const byK = {}; for (const o of existing) (byK[o.k] ||= []).push(o);
const T = k => en[`base.${k}.name`] || en[`base.${k}.menu_name`] || '';
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const out = [], spawns = [], ids = new Set(), drop = new Set(), skipped = { unmapped: 0, hidden: 0, dup: 0, outside: 0, replaced: 0 };
function push(o, into = out) {
  const [x, y] = o.xy;
  if (x < 0 || y < 0 || x > MW || y > MH) { skipped.outside++; return; }
  if (o.k !== 'card' && o.k !== 'spawn') {
    const near = (byK[o.k] || []).filter(p => Math.hypot(p.x - x, p.y - y) < NEAR);
    if (near.length && !SUPERSEDE.has(o.k)) { skipped.dup++; return; }
    if (ONE_PER_SPOT.has(o.k) && into.some(p => p.k === o.k && Math.hypot(p.x - x, p.y - y) < NEAR)) { skipped.dup++; return; }
    if (near.length) { const p = near.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (!drop.has(p.id)) { drop.add(p.id); skipped.replaced++; } }
  }
  let id = ('d-jr-' + slug(o.key)).slice(0, 60), n = 2;
  while (ids.has(id)) id = ('d-jr-' + slug(o.key)).slice(0, 56) + '-' + n++;
  ids.add(id);
  const d = clip(o.d, 500);
  into.push({ id, k: o.k, x, y, t: clip(o.t, 80), ...(d ? { d } : {}), ...(o.set ? { set: o.set } : {}) });
}

for (const set of sets) for (const c of (Array.isArray(set) ? set : [set])) {
  // Vehicle spawn points by model go to their own file, loaded only when the category is switched on
  if (/^native_vehicle_/.test(c.group || '') && c.group !== 'native_vehicle_unique') {
    const model = T(c.key) || 'Vehicle', cls = T(c.group);
    for (const m of c.markers || []) if (!m.hidden) push({ key: m.key, k: 'spawn', xy: toXY(m.x, m.y), t: model, d: [cls, en[`base.${m.key}.desc`]].filter(Boolean).join(' · ') }, spawns);
    continue;
  }
  const k = CAT[c.key] || GROUP[c.group];
  if (!k || !ours.has(k)) { skipped.unmapped += (c.markers || []).length; continue; }
  const catName = T(c.key);
  for (const m of c.markers || []) {
    if (m.hidden) { skipped.hidden++; continue; }
    const name = T(m.key) || en[`base.${c.key}.marker_name`] || catName || 'Location';
    const info = en[`base.${m.key}.hint`] || (m.descriptionI18nKey && en[`base.${m.descriptionI18nKey}.desc`]) || en[`base.${m.key}.desc`] || en[`base.${c.key}.marker_desc`] || '';
    const parts = [];
    if (catName && catName !== name && k !== 'card') parts.push(catName);
    if (m.doorCode) parts.push(`Door code: ${m.doorCode}`);
    if (info) parts.push(info.replace(/\s*Map alignment is estimated\.?/i, '').trim());
    const t = k === 'card' ? `${catName} card: ${name}` : name;
    push({ key: m.key, k, xy: toXY(m.x, m.y), t, d: parts.filter(Boolean).join(' · '), set: k === 'card' ? catName : undefined });
  }
}
for (const w of wild) {
  const P = w.positions || []; if (!P.length) continue;
  const gx = P.reduce((a, p) => a + p[0], 0) / P.length, gy = P.reduce((a, p) => a + p[1], 0) / P.length;
  push({ key: w.key, k: 'animal', xy: toXY(gx, gy), t: en[`ui.wildlife.${w.key}`] || w.key, d: `Roams this area (${P.length} known spawn spots); the pin marks the middle of its range.` });
}

const write = (f, a) => { a.sort((p, q) => p.id.localeCompare(q.id, 'en', { numeric: true })); writeFileSync(join(root, 'data', f), '[\n' + a.map(o => JSON.stringify(o)).join(',\n') + '\n]\n'); };
write('gtavimap.json', out);
write('vehicle-spawns.json', spawns);
// Take out the Open GTA 6 Map entries replaced above (that file is generated by import-open-gta6-map.mjs)
if (drop.size) write('open-gta6-map.json', existing.filter(o => !drop.has(o.id)));
console.log(`Wrote ${spawns.length} vehicle spawns to data/vehicle-spawns.json; removed ${drop.size} replaced entries from data/open-gta6-map.json`);
const cnt = {}; out.forEach(o => (cnt[o.k] = (cnt[o.k] || 0) + 1));
console.log(`Wrote ${out.length} markers to data/gtavimap.json`);
console.log(Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '));
console.log('Skipped:', JSON.stringify(skipped));

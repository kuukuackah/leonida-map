# Leonida map kit — handoff for Claude Code

An unofficial, fan-made interactive map of Leonida (GTA VI), hosted as a static site on GitHub + Vercel. This doc explains what exists, how it works, and what to do next.

> **Before changing anything:** I (the owner) already have some things set up locally (repo, Vercel project and/or other files). Look at the current repo first, compare it with what this doc describes, and ask me before overwriting or restructuring anything that differs.

---

## 1. Current state

- A working single-page app: `index.html` (vanilla JS, no build step).
- Leaflet 1.9.4 (2D map) and Three.js r128 (3D view), both loaded from cdnjs.
- The **official Leonida map** (source image 11738 × 16384) has been cut into 512 px JPEG tiles at zoom levels 0–4. Level 4 = the map at **5869 × 8192 px** (half of native resolution).
- 55 named **Places** come from labels on the official map (approximate positions, hard-coded in `index.html` as `PL`).
- Loot categories exist but are **empty**. No real loot coordinates exist yet (see §6).
- `data/markers.json` holds shared markers (currently `[]`) that load for every visitor.
- Player state (collected items, notes, their own markers, route, filters) lives in `localStorage` under the key `leomap.v2`.

## 2. Files

| Path | Purpose |
|---|---|
| `index.html` | The whole app: HTML, CSS, two `<script>` blocks (2D app, then the 3D view) |
| `tiles/{z}/{x}/{y}.jpg` | Map tiles, z = 0–4, 512 × 512, padded with ocean colour `rgb(4,174,202)` |
| `map3d.jpg` | 2935 × 4096 copy of the map used as the 3D texture |
| `data/markers.json` | Shared marker data (array) |
| `vercel.json` | Immutable cache for `/tiles/*` and `/map3d.jpg`, no cache for `/data/*` |
| `README.md` | Public readme: run, deploy, marker format |

Run locally with `npx serve .` or `python -m http.server`. `fetch()` of `data/markers.json` fails over `file://`.

## 3. Coordinate system (important)

- Leaflet `L.CRS.Simple`, `tileSize: 512`, `maxNativeZoom: 4`, `maxZoom: 6` (overzoom), `minZoom: -1`.
- **Marker `x`/`y` = pixel position on the 5869 × 8192 zoom-4 image**, origin top-left.
- Convert with `map.unproject([x, y], 4)` → LatLng and `map.project(latlng, 4)` → pixels (helpers `ll()` and `xy()`).
- Constants in code: `MW=5869`, `MH=8192`, `Z=4`.
- **Scale:** the printed scale bar on the official map gives **656.5 px per mile** at this resolution (`PPM`). Used for route distances (straight-line).
- 3D view: plane of `MW/8 × MH/8` world units; `P(x,y)` maps map pixels to 3D (`x/8 - MW/16`, `y/8 - MH/16`).

If you ever re-tile at full resolution (z = 5, 11738 × 16384), all stored coordinates must be doubled. Keep z = 4 as the canonical coordinate space, or write a migration.

## 4. Data model

### Category keys (`cats` in `index.html`)

| key | name | collectible | in-game total* |
|---|---|---|---|
| `place` | Places | no | built-in |
| `card` | Collectible cards | yes | 480 (18 sets) |
| `under` | Underwater discoveries | yes | 33 |
| `waink` | WAiNK scans | yes | 108 |
| `stunt` | Stunt jumps | yes | – |
| `meteor` | Meteorites | yes | – |
| `coin` | Gold doubloons | yes | – |
| `book` | Magazines and books | yes | – |
| `animal` | Legendary animals | yes | 9 |
| `safe` | Safehouses | no | – |
| `store` | Stores | no | – |
| `mine` | My markers | no | – |

\*Totals as reported by guide sites in Nov–Dec 2026. Verify them in-game before relying on them.

### Shared marker (`data/markers.json`)

```json
{ "id": "d-card-001", "k": "card", "x": 3120, "y": 4410, "t": "Nine1Nine Dancers · Jesenia", "d": "Upstairs, behind the bar" }
```

- `id` must be unique and stable. Progress is keyed by id, so **never renumber ids**. Shared ids start with `d-`, user markers with `m-`, places with `pl-`.
- Loaded at boot and validated (bad entries are dropped; unknown `k` falls back to `mine`; text is length-capped).
- **All loaded text is rendered escaped** via `esc()`. Keep it that way.

### Local state (`localStorage['leomap.v2']`)

```js
{ col: {id:1}, off: {catKey:1}, notes: {id:"text"}, pins: [{id,k,x,y,t}], route: [ids], hide: bool }
```

## 5. Features already built

- Category filters with collected/mapped/total counts and progress bars; overall progress in the header.
- Search across marker names, categories and the player's notes.
- Mark collected, hide collected (H), fly to nearest uncollected (N).
- Add markers in any category (Add tab, P), rename and delete your own.
- Logger (D): each map click appends `{"k","x","y"}` to a textarea; "Add all as markers" bulk-imports.
- "Copy as markers.json": exports shared + user markers in the shared-file format, for committing.
- Route planner: ordered stops, miles/km, nearest-neighbour "shortest order", collect-all.
- Notes on any marker; share link per marker (`#m-<id>` hash opens it).
- Backup/restore as JSON text; reset with a two-step confirmation.
- 3D view (3 key): the real map as a tilted textured plane, markers as standing pins, custom orbit/pan/pinch controls, click a pin to open its card.
- Dark UI, mobile bottom-panel layout, keyboard shortcuts.

## 6. Ground rules

- **Don't scrape or copy** marker data, tiles or code from other fan maps (e.g. jeanropke's GTAVIMap; its author forbids redistribution) or from guide sites. Locations must come from our own play or from contributors.
- The map image is Rockstar's artwork. Keep the site **non-commercial** and clearly unofficial.
- No fake data: never invent loot positions. A "Places" pin may be approximate only because it's labelled that way.
- Keep it a static site unless I agree to add a backend.

## 7. Suggested next steps (ask me which to do first)

1. **Restructure for maintainability:** move CSS and JS out of `index.html` (`css/app.css`, `js/map.js`, `js/three-view.js`, `js/data.js`). Optionally switch to Vite. If so, update the Vercel preset and keep `tiles/` in `public/`.
2. **Split data per category:** `data/cards.json`, `data/underwater.json`, … plus a small loader. Easier to review in pull requests.
3. **Card sets:** add an optional `set` field to card markers and show sub-filters for the 18 sets.
4. **Contributions:** a "Suggest a location" flow that opens a pre-filled GitHub issue (`https://github.com/<owner>/<repo>/issues/new?title=...&body=...`). Add a GitHub Action that validates `data/*.json` (schema, unique ids, coordinates within bounds) on each PR.
5. **Marker clustering** once counts get high (e.g. Leaflet.markercluster) so 480 cards stay readable.
6. **URL state:** keep active filters in the hash (plain `#name` style only).
7. **Full-resolution tiles (z = 5)** if the hosting size is fine (~1,000 tiles). Mind the coordinate note in §3.
8. **SEO/social:** `og:image`, description, favicon, a `/about` section with the disclaimer.
9. **PWA:** offline tile cache via a service worker for use on a phone next to the console.

## 8. Testing checklist

- Serve locally. The page loads with no console errors, and tiles stay crisp up to zoom 4.
- Add a marker → reload → still there. Export → paste into `data/markers.json` → reload → it appears for a fresh profile.
- Route distance for two points one scale-bar mile apart reads ≈ 1.0 mi.
- 3D view opens and pins are clickable. Toggling back to 2D keeps state.
- Mobile width (≤ 760 px): panel sits under the map and stays usable.

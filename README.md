# Leonida map kit

An unofficial, fan-made interactive map of Leonida (GTA VI). Plain HTML, CSS and JavaScript with MapLibre GL and the PMTiles reader from a CDN (GPU-drawn map, pins, clusters and 3D tilt). There is no build step and no backend.

## What's in here

| Path | What it is |
|---|---|
| `index.html` | The whole app |
| `tiles/{z}/{x}/{y}.jpg` | The official map cut into 512 px tiles (zoom 0–5; zoom 5 is full resolution), with a light colour and sharpness boost |
| `scripts/make-tiles.swift` | Re-cuts the tiles from the HD map image (macOS): `swift scripts/make-tiles.swift <map.jpg> tiles` |
| `data/markers.json` | Shared markers that every visitor sees |
| `data/open-gta6-map.json` | About 10,000 locations from [Open GTA 6 Map](https://github.com/fbritoferreira/gta6) (CC BY 4.0), converted to this map |
| `scripts/import-open-gta6-map.mjs` | Re-imports that file from their latest data |
| `data/gtavimap.json` | About 2,100 more locations from [GTAVIMap](https://jeanropke.github.io/GTAVIMap/) by jeanropke (cards with their sets, payphones, ATMs, legendary animals...) |
| `data/vehicle-spawns.json` | About 10,500 vehicle spawn points by model, from GTAVIMap; loaded only when that category is switched on or a search runs |
| `scripts/import-gtavimap.mjs` | Re-imports that file (run after the Open GTA 6 Map import) |
| `vercel.json` | Long-term caching for tiles; no caching for the data |
| `scripts/validate-data.mjs` | Checks `data/*.json` (format, unique ids, categories, coordinates) |
| `.github/` | Data check on every pull request, and the "Suggest a location" issue form |

## Run it locally

`fetch()` doesn't work from `file://`, so serve the folder:

```
npx serve .
# or
python -m http.server 8000
```

## Deploy (GitHub + Vercel)

1. Create a new repository on GitHub and upload everything in this folder (or `git init`, `git add .`, `git commit`, `git push`).
2. On vercel.com choose **Add New → Project**, import the repository and pick the **Other** framework preset. Leave the build command and output directory empty.
3. Press **Deploy**. Every push to `main` redeploys automatically.

## Adding loot locations

Only add spots found in the game by you or a contributor, or from a source whose licence allows reuse (credit it). Never copy positions from maps or guide sites that don't allow it.

### Your own finds

1. Open the site and pick a category on the **Add** tab.
2. Click spots on the map, or turn on the logger in **Tools** to log many at once.
3. In **Tools**, press **Copy as markers.json**, paste the result over `data/markers.json` on GitHub and commit. Vercel redeploys and everyone sees the markers.

### Suggestions from players

Players place a marker, open it and press **Suggest for the map** (or **Suggest all my markers** in **Tools**). That opens a new GitHub issue labelled `location` with the marker data as JSON. To accept one, copy the JSON into `data/markers.json`, give it an `id` and commit or open a pull request.

The repository that receives suggestions is set by `REPO` near the top of the script in `index.html`. Create a `location` label on GitHub so the issues are tagged.

### Checking the data

```
node scripts/validate-data.mjs
```

The same check runs on every pull request and push that touches `data/`. It fails on invalid JSON, duplicate ids, unknown categories, coordinates outside the map and over-long text, and warns about two markers of the same category within 8 px of each other.

Each marker looks like this:

```json
{ "id": "d-card-001", "k": "card", "x": 3120, "y": 4410, "t": "Nine1Nine Dancers · Jesenia", "d": "Upstairs, behind the bar" }
```

- `id`: starts with `d-`, lowercase letters, digits and dashes. Never change an id once published, because players' progress is stored by id.
- `k`: a category key from `cats` in `index.html` (for example `card`, `under`, `waink`, `stunt`, `meteor`, `coin`, `book`, `loot`, `package`, `vehicle`, `safe`, `store`). The validator reads the list from there.
- `x`, `y`: whole pixels on the map at 5869 × 8192 (zoom level 4), from the top-left corner.
- `t`: name, up to 80 characters. `d` (optional): description, up to 500 characters. `set` (optional): card set name.

## Data from Open GTA 6 Map

Most loot and activity locations come from [Open GTA 6 Map](https://github.com/fbritoferreira/gta6) by fbritoferreira and contributors, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The credit shows in the map corner and in each imported marker's card; keep it visible.

Changes made: positions converted from their map units to this map's pixels (affine fit on the 25 highway shields printed on Rockstar's map, median error about 7 px), categories renamed or merged into this map's categories, long text shortened, places this map already has left out, screenshots not included.

To refresh from their latest data:

```
node scripts/import-open-gta6-map.mjs
node scripts/validate-data.mjs
```

Imported ids start with `d-ofm-` and are built from their ids, so players' progress survives a refresh.

## Base maps

**Day** and **Night** are GTAVIMap's map tiles by jeanropke, loaded from its CDN as PMTiles. Its About page allows reusing its data and publishes the tile URLs (`data/tile-versions.json`, "use the version listed under latest"); the app reads that list so it follows new versions. The map imagery is Rockstar Games'. The game world maps onto Web Mercator tile (127,127) at zoom 8 (game x −15872…8704, y 13312…−11264), which is how our markers are placed on it.

**Print** is our own tiles of the official map (`tiles/`), redrawn on the fly into the same tile grid; it also works if GTAVIMap's CDN is down.

## Data from GTAVIMap

More locations come from [GTAVIMap](https://jeanropke.github.io/GTAVIMap/) by jeanropke. Its About page allows reusing its data ("subject to the rights of the game's owners"); its source code needs the author's permission, and none of it is used here. The credit shows in the map corner and in each imported card.

Changes made: positions converted from game coordinates, categories merged into this map's, locations already in `open-gta6-map.json` left out (same category within 30 px), vehicle spawn points written to their own file (loaded on demand), screenshots left out, its unique weapons and vehicles used in place of matching Open GTA 6 Map entries, legendary animals pinned at the middle of their range. Collectible cards come only from GTAVIMap, because its list is split into the 18 sets.

```
node scripts/import-open-gta6-map.mjs
node scripts/import-gtavimap.mjs
node scripts/validate-data.mjs
```

## Icons

Category symbols are from [Lucide](https://lucide.dev) (ISC licence, `licenses/lucide-ISC.txt`); the gun, basketball and parachute are drawn for this map. They show the same things as the game's icons, but they are not Rockstar's artwork.

## Notes

- The map image is Rockstar Games' artwork. This project is unofficial, non-commercial and not affiliated with Rockstar or Take-Two.
- Players' collected items, notes and routes are saved in their own browser (localStorage).

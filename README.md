# Leonida map kit

An unofficial, fan-made interactive map of Leonida (GTA VI). Plain HTML, CSS and JavaScript with Leaflet and Three.js from a CDN. There is no build step and no backend.

## What's in here

| Path | What it is |
|---|---|
| `index.html` | The whole app |
| `tiles/{z}/{x}/{y}.jpg` | The official map cut into 512 px tiles (zoom 0–4) |
| `map3d.jpg` | Smaller copy of the map used as the 3D view's texture |
| `data/markers.json` | Shared markers that every visitor sees |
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

Only add spots found in the game by you or a contributor. Never copy positions from other fan maps or guide sites.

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
- `k`: one of `card`, `under`, `waink`, `stunt`, `meteor`, `coin`, `book`, `animal`, `safe`, `store`.
- `x`, `y`: whole pixels on the map at 5869 × 8192 (zoom level 4), from the top-left corner.
- `t`: name, up to 80 characters. `d` (optional): description, up to 200 characters. `set` (optional): card set name.

## Notes

- The map image is Rockstar Games' artwork. This project is unofficial, non-commercial and not affiliated with Rockstar or Take-Two.
- Players' collected items, notes and routes are saved in their own browser (localStorage).

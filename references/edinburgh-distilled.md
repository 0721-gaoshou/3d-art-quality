# Distilled from Edinburgh Through-the-Lens

Reference learning project: `references/edinburgh-through-the-lens/` — fetched on first run with
`node scripts/fetch-references.mjs edinburgh` (full upstream source at commit `1bc5166`, MIT code / CC BY 4.0
assets; `python tools/assets.py` adds the 68 Poly Haven files with SHA-256 checks).
Built with GPT-6.3 Astra + Codex + Blender 5.2 LTS: 14 stills, a 44 s camera-reel film, two 360° panoramas;
two editable `.blend` projects, each 1,413 meshes / 8,209,619 faces / 683 materials / 46 rigs / 13 vehicles.
This file extracts the reusable engineering and art-direction patterns; the fetched source is the ground truth. It includes `materials/` (fonts; the 68 Poly Haven files come from `tools/assets.py`), `survey/` (OSM + LiDAR) and `sound/`, so `tools/assets.py check` passes offline and the `.blend` can be rebuilt without network once `requirements.txt` is installed.

## 1. Pipeline shape: prepare caches → assemble in Blender → verify by reopening

- Two-stage build. Plain CPython 3.12 (numpy, scipy, shapely, pyproj, mapbox-earcut, triangle, opencv, Pillow) runs per-district
  scripts that stream compact pickle records into `cache/<part>.bin` (`src/craft.py` `File`, `Mesh.push`). Blender 5.2 then reads those
  caches and builds meshes/materials/text/lights (`src/blend.py`). No geometry code runs inside Blender; no `bpy` inside the district scripts.
- `tools/build.py` owns the pipeline: `PARTS` = 28 districts (`street flights closes civic bronze cross west devil mile bridge kirk station
  cockburn traffic paving service rainbed streetlife walkers terrace garden ward ends uppermile princes highcast parliament eastsky`).
  `prepare` runs `src/<part>.py` (first `street` alone to lay shared map/grade caches, then a ThreadPool of the rest, default 3 jobs),
  merges the weather atlas (`src/weather.py`), then `blocking.py` (vehicle/pedestrian paths). `prints` / `reel` run
  `blender -b --factory-startup --disable-autoexec -P src/blend.py -- --preset look --parts <all> --views none --cameras albumcam.py
  --extra printroom.py --pack --bevel --save <name>` and then `verify.py`.
- Guard rails: `assets.py check` (SHA-256) runs before every build; a build refuses to overwrite an existing `.blend`
  ("Preserved existing project. Move or rename it first"); caches are written to `*.work` and atomically renamed with retries because
  Windows previews may hold the old file open; same retry pattern for `Runoff.png` and every cache write.
- Scene facts are stored as custom properties on the scene/collections/objects (`Geodesy`, `Setting`, `Plan`, `History`, `Origin`, `Bearing`,
  `Plate width/height`, `Selection`, `Print`) — readable by `verify.py` and by anyone opening the file.

## 2. Geometry toolkit patterns (`src/craft.py`)

- **Wall-local coordinates.** Every facade part is authored in `(u, d, z)`: `u` along the wall, `d` outward toward the street, `z` height
  above datum (`Wall.pos(x, d, z)`, `at`, `local`, `sub`, `face`, `panel`, `block`, `extrusion`, `poly`, `section`, `beam`, `pipe`, `rod`).
  `facades(mesh, polygon)` walks shapely rings CCW so "positive d faces the street" holds for every side. The same helpers work for
  curved walls (`f.arc`, radius-aware stone length).
- **Stable seeds.** `stable(*key)` = 32-bit `blake2b` of the key string; `rng('masonry', mesh.name, a, b, z0)` gives identical stones on every
  machine and every rebuild — no global random state, no seed drift when code order changes.
- **Cache record types** (`File.push(kind=…)`): `GROUP` (collection path `"01 / Ways / Rainwater"` + description + props), `MESH`
  (verts, loop indices, loop counts, per-face material slot, `tone`/`age` arrays, optional UVs, smoothing mask, bevel, origin),
  `TEXT` (string, position, direction, target width/height, font, extrude, tracking), `LIGHT` (color, watts, radius or rect size, target),
  `COPY` (linked duplicate of a named prototype at position/angle/scale).
- **Mesh primitives** (`Mesh`): `shell` (ring loft), `solid` (shapely polygon with holes extruded via earcut), `surface` (triangulated
  height-field), `lathe`/`ball`/`cyl`, `rod`, `pipe` (parallel-transport frames along a polyline), `section` (profile sweep along the wall),
  `extrusion`, `poly` (polygon with a reveal wall and optional back face). `round` ranges mark only curved parts as smooth.
- **Two per-face float attributes drive all material variation:** `Quarry` (tone, default 1.0) and `Patina` (age, default 0.0). They become
  Blender `FLOAT` face attributes named `Quarry` / `Patina` (`src/blend.py`), read by materials with an `Attribute` node — cheaper and
  sharper than vertex colours for per-stone variation.

## 3. Coursed masonry (`src/stone.py`)

- `coursing(f, z0, z1, holes, style=…)` builds the substrate as a solid polygon cut through every opening (`skin.difference(unary_union(holes))`),
  a recessed mortar/joint plane 21 mm behind, then individual stone boxes clipped to the skin (`p.intersection(skin)`), with 2–5.5 mm joints.
- Course heights and stone lengths come from per-style tables (`sneck`, `fine`, `ashlar`, `rustic`, `base`, `boss`), with random split
  courses (`pieces` split vertically, sometimes horizontally), short last stones clamped to the wall end.
- Per stone: gaussian tone `min(1.32, max(.71, gauss(1, .097)))`; 1.6 % "repair" stones (×1.16, different material), 2.7 % darker, 1.6 % ochre;
  age = `uniform(0, .09) + .17·clamp(1 − (baseZ + 1 − z))` so grime accumulates near the ground. A `dye` callback can override material/tone/age
  per stone position.
- `rich` detail budget: only stones below `baseZ + 6.4 m` (or `rich=2`) get the full `battered()` block — front face tilted ±0.7–1.2 %,
  irregular dressed edge bevel (0.4–1.6 cm), 3 side faces and a back; upper courses get a 2-face relief with fewer vertices. Same silhouette,
  far fewer tris.
- `mould()` sweeps named profiles (`string`, `belt`, `cornice`, `drip`, `ledge`) given as `(out, height)` metre pairs; `voussoirs()` cuts an
  arch into wedge extrusions with a raised keystone; `tooth()` dentils; `carved_roundel()` and `baluster()` lathe profiles.
- `src/weather.py` `Exposure` returns a UV-mapping closure per wall so each elevation's runoff mask lands in its atlas slot.

## 4. Runoff / weathering atlas (`src/weather.py`)

- Generated from geometry, not photos: 8 zone rectangles packed into an 8192² RGB atlas (`cross`, `closes`, `civic`, `cockburn`, `market`,
  `mile`, `station`, `kirk`), each wall placed with a 3 px replicate border; `Exposure.add(bounds, holes, sills, pipes, baseZ, seed, strength)`
  returns `(u, z) → atlas UV`; `merge()` stitches zones into `materials/Runoff.png`.
- `runoff()` model: octave noise fields (large, broken, pores, grit, vertical `drip` 1.3 px wide, anisotropic `streak`) → base black soot;
  head-of-wall shelter term `exp(−(head − z)·rand)`; for every sill/ledge a horizontal deposit row plus exponential decay band below it and
  random drip points at both ends; for every downpipe a narrow vertical streak and deposits every 2.35–3.6 m; a row-by-row gravity pass
  (previous row × decay, 1.75 % lateral spread) produces the water/trace columns; Gaussian blur turns them into moisture and mineral bands;
  foot damp `exp(−(z − baseZ − .1)·1.68)` at the base; final `clip((black + .07) · strength, 0, .98)`.
- Channels: ferric oxide (R), organic damp/moss (G), black soot (B). Consumed by the stone materials as UV-mapped masks.

## 5. Wet road and standing water (`src/roadsurface.py`, `src/rainbed.py`)

- `finishes.Graph` builds Cycles node graphs in code with named nodes/labels; `roadsurface.road(key)` shows the wet-road recipe:
  - World-space metric coordinates: `g.geo()` (NewGeometry Position) × scale factors; anisotropic noise tuples like `(2.3, .22, 1.)` for
    wheel traces or `(54.4, 52.7, 5.4)` for gravel patches; box-projected Poly Haven scans (`projection='BOX'`, `projection_blend=.14`).
  - Height field `profile` = low-frequency hollows + broken edges + wheel lines + vertex/face `Patina`; wet mask `MapRange(profile, .325, .596, .1, .94)`;
    puddle border `MapRange(profile, .541, .569)`.
  - Roughness = `mix(wet, rough·.45 + .31, rough·.27 + .184)`; **Coat Weight** = `MapRange(wet, .08, .92, .185, .916)` (water film),
    **Coat IOR 1.334**, **Coat Roughness** = `mix(border, MapRange(wet, .1, .92, .43, .143), .032)`.
  - **Coat Normal** = `mix(border, scattered_bumps, smooth_surface_bump)` — inside puddles the water surface fills the depressions
    ("fill depressions to water table") while dry areas keep micro bump; base colour is darkened with wetness (`× (−.48·wet + 1.025)`).
  - Asphalt gets `Specular IOR Level .219`, warm `Specular Tint`/`Coat Tint`, and a 5-level bump chain (micrograin → aggregate → patches → road → cast grit).
- `rainbed.py` builds actual water geometry:
  - `spill()` puddles as ellipses whose radius is modulated by 3/5/9-lobe sinusoids plus noise (jagged perimeter, no opacity card); union then
    `buffer(+.012).buffer(−.012)` rounds joins; clipped to tarmac mask or inset from kerbs/flagstone arrises.
  - `fillet()` raises a thin water surface 1.5–3.4 mm above the substrate and writes **metres to the pool boundary** into UV `v`, so the material
    can fade depth/roughness from the edge inward; on tarmac the vertices are projected onto the actual road triangles.
  - `linepatch()` stamps three nested ribbons at 1.19 / 1.51 / 1.77 mm (street_line, street_seal, street_crack) plus branches and mastic dots —
    crack sealing and tar seams as geometry stacked in millimetres, not textures.

## 6. Blender assembler and materials (`src/blend.py`, `src/finishes.py`, `src/lens.py`)

- `read_factory_settings(use_empty=True)`; `filepaths.save_version = 0`; metric units; collections from the record path tokens with
  `History`/props; objects keep a local pivot (`ob.location = origin`, verts relative).
- Mesh upload with `foreach_set` (vertices, loop vertex indices, polygon loop starts, material indices, `use_smooth` array, UV layer
  `Meters`), `mesh.update(calc_edges=True)`; face attributes `Quarry`/`Patina`; optional Bevel modifier (`Dressed edges`, segments 2,
  angle limit 0.55, harden normals) only when `--bevel` is passed; `COPY` records instance a prototype's mesh data; FONT curves are scaled to
  the requested width/height from their bound box; AREA/POINT lights aim with `to_track_quat('-Z','Y')`.
- Save: `pack_all()`, `save_as_mainfile(filepath, compress=True, relative_remap=True)`; render output path stored relative (`//plates/…`).
- `finishes.Graph` = tiny node-DSL: `tex(key, slot, size, box)`, `noise(scale, detail, rough, dist)`, `range`, `mix`, `product`, `scale`
  (MULTIPLY_ADD), `bump`, `normal`, `attr`, `ao`, `emit`; `finish()` auto-lays the graph out topologically by rank. `STONE` dict holds ~30
  quarry/dressing colours; `quarried(key)` builds one sandstone material per key.
- Cameras (`lens.py`): `eye(key, name, p, q, lens, aspect, shift_y, clip, vertical)`; sensor 36 mm; **`shift_y` corrects verticals** like a
  shift lens instead of tilting the camera; per-plate aspect stored on the camera (`Plate width/height`); DOF focus = distance to target;
  `select(scene, cam, width)` sets resolution from the plate aspect.
- Atmosphere: one HDRI rotated (`Mapping` Z 132°), two Background nodes — visible sky strength 3.38 vs ambient 0.847 — mixed by
  `LightPath.Is Camera Ray`; a MULTIPLY colour (1.128, 1.01, .944) warms the ambient balance.
- Cycles: samples + adaptive threshold (.04 / .014 / .007), persistent data, denoise, max bounces 6 (diffuse 2, glossy 4, transparent 8),
  `sample_clamp_indirect = 9`, `pixel_filter_type = 'BLACKMAN_HARRIS'`, `filter_width = 1.25`, 16-bit PNG for ≥96 spp, AgX Medium High
  Contrast, exposure .55, try OPTIX then CUDA for GPU.

## 7. Real geodata (`src/geography.py`)

- OSM XML → local metric frame anchored at one lat/lon, +Y rotated to the camera bearing (165.35° true), via pyproj with the OSTN15 grid
  shipped in `survey/`; `map.cache` pickle built when `town.osm` is newer.
- LiDAR 50 cm DSM/DTM `.npy` sampled bilinearly with `scipy.ndimage.map_coordinates`; `spot()` = percentile over a radius; `levels()` = percentiles
  per polygon; `survey_view()` renders a hillshaded debug map with grid labels, road classes and per-building heights.

## 8. Verification and process

- `src/verify.py` reopens the saved packed `.blend` and asserts: every file-backed asset packed, no linked libraries, mesh/polygon/material/
  armature/vehicle counts above floors, engine = Cycles, metric units; for the prints project: 14 scenes, each scene's resolution, samples,
  lens, focus distance and f-stop equal `Edinburgh/Manifest.json`; curated order matches `selection.json`; each scene has its own compositor
  group with an RLayers node bound to it; for the reel: 1000 frames, 14 timeline markers, packed sound hash equals the source WAV, and each
  take's camera position drifts < 0.025 m and focus < 0.04 m at first/mid/last frame. Writes `logs/verify-<kind>.json` with file SHA-256.
- `docs/process.md` is a 90-round trial-shot log: each row names the round, what was checked and what changed (e.g. "stone faces use flat
  normals; smooth range only on pipes, lamp shades, handrails"; "puddle edges were hard — store metres to the edge and vary film depth";
  "stone too red, bridge and windows too bright — adjust per sandstone and glass reflection"). Treat this as the template for an
  iteration receipt table in any hero scene.

## 9. Beyond textures: the realism stack

Textures are only the last 20 %. What makes the Edinburgh stills read as photographs, in order of impact:

### 9.1 Geometry that follows real architecture (`src/craft.py`, `src/stone.py`, district scripts)

- Every building is modelled to a specific real building (HES listing IDs, build dates — 1894–96 bridge, 1928 Evening News press), with structural logic: coursed stone walls, recessed openings with sills/lintels, window frames with glazing bars, mouldings (string/belt/cornice/drip/ledge profile sweeps), quoins, parapets, gables, chimneys with pots, lead flats, slate courses, cast-iron downpipes, gutters, shopfronts with glazing and interiors behind them (tables, chairs, pendant lamps, shelves), signs, street furniture, bikes, litter, 13 vehicles, 46 rigged people. Density and correct scale come first.
- Edge treatment: every dressed stone block gets a slightly tilted front (±0.7–1.2 %) and an irregular edge bevel (4–16 mm); a Bevel modifier ("Dressed edges", segments 2, angle 0.55, harden normals) runs over the assembled geometry; stone faces stay flat-shaded while only pipes, lamp shades and handrails are smooth-shaded — mixed normals are what make masonry read as stone instead of clay.
- Detail budget by height/distance: full blocks only on the lowest ~6.4 m (`rich`), a 2-face relief above; whole walls as simple polygons for out-of-sight/background (`rich=-1`). Window reveals are two-order chamfers with real depth (0.2–0.4 m), not textures.
- Real survey data (`src/geography.py`): OSM footprints + LiDAR heights give true street widths, slopes, steps and building heights; the eye accepts a scene as "a real place" when perspective and slopes match the reference.

### 9.2 Weathering derived from the building, not from noise (`src/weather.py`, `src/finishes.py`)

- Per-stone tone (`Quarry`) and age (`Patina`) attributes; ~1.6 % repair stones, ochre stones, darker stones; grime rising near the ground.
- Runoff atlas from openings/sills/downpipes + gravity pass: soot in rain shadows, algae/damp growth on ledges, rust runs under ironwork. `quarried()` mixes three channels: damp growth `mix(organic·.86, col, #434426)`, oxide run `mix(oxide·.67, col, #74381b)`, coal dust retained in recesses `mix(crust, col, col·(.089,.09,.103))` and "scoured to the orange bed" where rain washes the face clean — the contrast between freshly washed and sheltered stone is the single biggest realism cue in the masonry.
- AO node (`ao(.302)`) multiplied into the colour for carbon gathered under projections.
- Wet steps (`rainsteps`): pooling noise + footfall polish → water film mask drives albedo darkening (`× (−.49·film + .925)`), roughness (`× −.368 + .58`), Coat Weight 0.38–1.0, Coat Roughness 0.245→0.048 and a rippled Coat Normal.
- Roofs: wind-driven wetting and runnel noise; "silver slate" gets a water film (Coat Weight 0.14–0.47, Coat IOR 1.333, roughness 0.51→0.31) and a sky-tinted colour multiply; graphite slates darken by a fixed multiply.
- Painted wood/metal: broken varnish + exposed-edge noise drives roughness 0.15–0.60 and a rust texture mixed into the colour where edges are exposed (`paint()`); non-metal paint mixes `weathered_peeling_timber` into the paint on fleck noise ("old paint").
- Glass: two-interface Fresnel (`IOR 1.68–1.72`) × Transparent BSDF mixed with the Principled surface so you see the modelled room behind; wavy cylinder-glass bump + rain-rivulet bump; roughness 0.046–0.159 from the rivulet noise; dirt mask on plate glass; `warmglass` emits `#f6af75` at ~0.11 strength modulated by the room-shadow noise. Bronze is not a flat metal: patina noise + AO drive base colour (`#252924` → `#577f73`), metallic 0.84→0.16 and roughness 0.27→0.67.

### 9.3 Light and atmosphere (`src/lens.py`, `src/lightprint.py`, `src/printroom.py`)

- One HDRI, but sculpted: rotated/scaled, gamma-lifted (1.39) and tinted (`Rain light` multiply) for the visible sky, hue/saturation node for cloud shadows, and a second sky (overcast soil / citrus orchard) mixed in at 0.26–0.63 for a cumulus bank below the sun. A `Sun` lamp is aimed to match the sky break (azimuth/elevation in the weather table, energy 0.3–1.2, angular diameter 16–28° for soft shadows, warm colour), with a warm/cool balance multiply on the ambient.
- Visible sky (Background 3.38) vs ambient (0.847) split by `Light Path → Is Camera Ray`; 12 named weather "stocks" (White, Haar, Tea, Silver, Calton, Firth, Bracken, Ash, Lead, Forth, Gilt, Loch) each with rotation, ambient gain, visible sky, exposure, sun direction/height/energy/diameter/colour, fog depth multiplier and tint.
- Aerial perspective via the **Mist pass** (9.3–474 m, linear), multiplied by 0.096 and mixed toward `(.061,.071,.087)` — no world volume, so interiors and lights stay clean.
- Compositor: `ColorBalance` (cool daylight lift/gamma/gain, e.g. 1.002/1.006/1.012 → 1.012/1.003/1.012 → 1.0/1.0/0.984), `Glare` Bloom (threshold 1.35–1.52, strength 0.09–0.15, size 0.56, saturation 0.92). No heavy grading: the look is built in lighting and materials.
- Warm practicals are modelled and emissive (`GLOW` dict: lamps 1–31 strength, warm rooms 0.14–0.48, lanterns 14); `LIGHT` cache records add AREA/POINT lights with watts/colour/radius/target.
- Render: AgX High Contrast (print stock) or Medium High Contrast; OIDN denoise on GPU with `RGB_ALBEDO_NORMAL` passes and ACCURATE prefilter; adaptive threshold 0.0105 with min 18 samples; Blackman-Harris filter width 1.33; 16-bit PNG.
- Each plate can override exposure (`EV offset` on the camera) and resolution/gate; `printroom.py` clones the scene per plate with its own compositor tree while sharing all geometry.

### 9.4 Camera and composition (`src/lens.py`, `src/folio.py`, `src/editions.py`)

- 14 named plates, each a specific real view with a chosen lens (24–48 mm) and gate (portrait 2488×3106 for the hero, 1800×1200, 1900×1250, …), `shift_y` vertical correction, DOF focus = distance to the subject, f-stop from the manifest, and curated selection order (`selection.json`).
- Foreground / midground / background layering in every frame: wet road and car lights in front, people and lamp posts at mid distance, towers and skyline behind; leading lines (bridge parapet, street curve, tram rails).
- Storytelling props that imply use: puddles, fallen leaves, litter, parked bikes, bus at stop, people with umbrellas, warm pub windows against a cold street.

### 9.5 Process and post

- 90 trial-shot rounds (`docs/process.md`): each round names what was checked and what changed (normals on steps, puddle edge softness, stone redness, window reflection vs curtain light, chimney placement, etc.).
- The reel adds film-like shutter blending and grain (`src/shutter.c`, `src/finish.py`: shutter angles 136–165°, grain 0.76–0.8, temporal coupling) — the production DLSS 5 post is not in the repo; stills are native Cycles.
- Verification receipt (`src/verify.py`) and per-plate manifest (`Edinburgh/Manifest.json`).

### 9.6 Checklist distilled from the above

1. Model the real building's parts (openings, reveals, mouldings, roof, pipes, interiors) before adding any surface noise.
2. Give every stone/panel a per-face tone and age; add repair/odd stones; let grime rise from the ground.
3. Derive stains from geometry (ledges, sills, pipes, rain shadow) with a gravity pass; contrast washed vs sheltered.
4. Wet surfaces need a wetness mask driving albedo, roughness, coat weight, coat roughness and coat normal together; flatten coat normal in standing water.
5. Mix a Fresnel + Transparent glass so rooms are visible; give glass its own bump/roughness (waviness, rain, dirt).
6. Sculpt the sky (rotate, gamma, tint, second cloud layer) and match a sun lamp to its bright break; split visible sky from ambient by camera ray.
7. Use the Mist pass for aerial perspective; grade gently (cool shadows, warm practicals) and keep bloom restrained.
8. Compose per plate with a real lens/gate/shift; put story props in the foreground.
9. Iterate with a trial-shot table and a reopen-assert receipt.

## 10. How to apply it (mapping to this skill)

| Edinburgh pattern | Apply when | Where in this skill |
| --- | --- | --- |
| Prepare caches in CPython → assemble in Blender → reopen-verify | Any multi-district / multi-thousand-object scene | "Workflow for a new 3D task", `references/scene-package-and-asset-library.md` |
| Wall-local `(u, d, z)` authoring + shapely clipping | Facades, stone courses, openings, mouldings | "Geometry checklist", "Assembly" |
| Stable `blake2b` per-element seeds | Any procedural variation that must survive rebuilds | "Procedural systems" |
| Per-face `Quarry`/`Patina` attributes | Per-stone/per-panel tone and age without vertex-colour bloat | "Texture, UV and material checklist" |
| Runoff mask from openings/sills/pipes + gravity pass | Weathered stone/plaster elevations, soot/rain streaks | "Material response → Macro variation" |
| Wet road: roughness/coat weight/coat normal driven by a wet mask; puddles flatten coat normal | Rain-wet streets, plazas, puddles | "Material response", "Lighting and lookdev → Night" |
| Puddle film geometry with metres-to-edge in UV | Puddles on uneven paving / tarmac | "Geometry checklist" |
| `eye()` with `shift_y` vertical correction | Architectural photography framing | "Lighting and lookdev → Camera" |
| Is-Camera-Ray sky split + warm ambient multiply | Overcast/blue-hour exterior lighting | "Lighting and lookdev" |
| Reopen assertions against a manifest + JSON receipt | Before calling any `.blend` deliverable done | "QA, export and performance" |
| 90-round trial-shot table | Long hero-scene builds | "The four layers → 4. Iteration loop" |
| Real building logic: reveals, mouldings, pipes, interiors, flat stone vs smooth pipes | Any architecture hero scene | "Geometry checklist", "Assembly" |
| Washed vs sheltered stone contrast (runoff + coal dust + AO) | Sandstone/brick/plaster facades | "Material response → Macro variation" |
| Fresnel × Transparent glass over modelled rooms | Shopfronts, windows at dusk/night | "Material response → Glass/emissive" |
| Sculpted HDRI + matched Sun + Is-Camera-Ray split | Overcast / after-rain / blue-hour exteriors | "Lighting and lookdev" |
| Mist pass aerial perspective + restrained bloom/grade | Exterior vistas, street canyons | "Lighting and lookdev" |
| Per-plate lens/gate/shift/exposure, one shared world | Multi-shot hero scenes | "Lighting and lookdev → Camera" |
| Shutter blending + grain for film | Any animated camera reel | "Rigging, animation → Animation" |

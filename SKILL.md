---
name: 3d-art-quality
description: Make 3D scenes, models, and props look finished instead of rough or blocky, in Three.js, Blender, or Unity. Use when building or improving 3D visuals, procedural modeling, stylized architecture, props, vegetation, trees, characters, materials, textures, UV, lighting, or when a 3D result looks flat, plastic, or low-detail. Before starting a new 3D task, output a detailed pre-work prompt (including a route card) and wait for user confirmation. Rendering is opt-in only: never render or capture screenshots per round or automatically at completion — render only when the human explicitly asks. The score-gated, render-free modeling loop enforces hard rules on every edit: minimal-unit decomposition instead of big-block shortcuts, dimension-driven joins with clipping checks, and the direct-mesh vs human-modeling-craft route for draped garments (cloth simulation, sculpting, hand refinement). Distilled from the Windpost project and the reference projects under references/ (Edinburgh Through-the-Lens, TreeGen Studio, Humanoit, anime-pilot, anime-character-studio) plus open-source Blender skills; supports multi-.blend project hierarchies.
---

# 3D Art Quality

A finished 3D look comes from four layers stacked together, not from one trick. Rough results almost always miss layers 1–3.

## The four layers

1. **Geometry detail** — the biggest cause of "rough".
   - Do not assemble hero assets from raw Three.js primitives (`BoxGeometry`, `CylinderGeometry`, `SphereGeometry`). They have hard edges, no bevels, no micro-detail.
   - Generate geometry with Blender Python (`bpy`) scripts: bevels, modifiers, boolean cuts, lofted/swept profiles, individual tiles, stone courses, trim, joinery, small props.
   - Budget (upper limits, not targets): a hero building is up to 100k–225k triangles near, with a separate far LOD (~30–40% of the triangles); complex hero props up to 30k–45k; simple props stay low-poly (~0.5k–5k triangles). Do not inflate a simple object to reach a budget number.
   - Add the small stuff: gutters, chimneys, dormers, door/window frames, signs, mailboxes, crates, barrels, ivy, flowers, lanterns, grass tufts, rocks, mushrooms.
2. **Baked data + materials** — see the Texture, UV and material checklist below.
   - Bake per-vertex AO (raycast against the mesh) into vertex color/alpha — contact shadows in crevices do more for perceived quality than any shader tweak.
   - Use a vertex-color palette for tint variation, plus material categories (wood, plaster, stone, roof tile, metal, brass, glass, glow, leaf, grass, water, snow…).
   - Use tiling micro-surface textures (Poly Haven CC0 diffuse maps: wood, plaster, rock, grass, gravel, cobblestone) instead of flat colors.
   - Vary roughness/metalness per material; give glass, brass, and glow their own response.
3. **Lighting and post-processing** (render pass only — runs only when the human asks for renders)
   - Never judge a model from a flat viewport render. Use shadows, an environment map/HDRI or sky shader, ACES tone mapping, and post-processing (Bloom, SSAO/contact shadows, color grading, fog).
   - In Three.js: `renderer.toneMapping = ACESFilmicToneMapping`, `scene.environment` (HDR/RoomEnvironment), shadow-casting directional light, `EffectComposer` with Bloom/SSAO, fog, and a sky.
   - In Blender previews: Eevee/Cycles with HDRI, sun + sky, AO, and a real camera angle — not solid viewport shading.
4. **Iteration loop**
   - Iterate in fast loops with data, asserts and numeric checks only. **Never render or screenshot per round** — not during modeling, and not automatically at completion (see "Modeling loop: score-gated, render-free" below). Rendering is opt-in: only when the human explicitly asks for renders, run the look-dev/render pass: render → look at the screenshot → fix → re-render. Windpost's tree-quality results came from many rounds (a stylized-tree project of the user's took 23 scripts and an 89 MB `.blend`).
   - Keep QA notes and compare against a reference image (`refs/docs/target.md` in Windpost was an AI-generated concept image used only as art direction).
   - Keep a trial-shot table (Edinburgh's `docs/process.md` logs 90 rounds: round, what was checked, what changed) and a reopen receipt (`src/verify.py` reopens the saved `.blend` and asserts counts, cameras and packed assets against a manifest, writing a JSON with the file SHA-256).

## Reference projects (fetched on first run)

The five reference projects below are **not stored in this repository**. Their distilled rules live in `references/*-distilled.md`; the projects themselves are downloaded on first use at pinned commits:

```sh
node scripts/fetch-references.mjs              # all five (Node 18+, internet once)
node scripts/fetch-references.mjs edinburgh    # or one: edinburgh treegen humanoit anime-pilot anime-character-studio
node scripts/fetch-references.mjs --list       # pinned sources and destinations
```

Each lands in `references/<name>/` next to its `INDEX.md` (license, contents, commands). If `references/<name>/` contains only `INDEX.md`, run the fetch for it before reading source or relying on paths under it.

## Reference project: Edinburgh Through-the-Lens (fetched on first run)

A GPT-6.3 Astra + Codex + Blender 5.2 LTS procedural reconstruction of Edinburgh's Old Town: 14 stills, a 44 s camera-reel film, two editable `.blend` projects of 1,413 meshes / 8,209,619 faces / 683 materials. The source is **not stored in this skill**: on first use run `node scripts/fetch-references.mjs edinburgh` (from the skill root) — it downloads the upstream repo at commit `1bc5166` into `references/edinburgh-through-the-lens/` (MIT code, CC BY 4.0 models/renders; provenance and license in its `INDEX.md`), including `survey/` (OSM/LiDAR) and `sound/`; `python tools/assets.py` in that folder adds the 68 Poly Haven material files (≈300 MB, SHA-256 verified). Reusable patterns are distilled in `references/edinburgh-distilled.md`. Open it when a scene needs street-scale procedural masonry, weathering or wet ground.

- **Pipeline**: prepare geometry caches in plain CPython (numpy/scipy/shapely/pyproj/earcut) per district → assemble in Blender from those cache records → reopen the saved `.blend` and assert counts, cameras and packed assets (`tools/build.py`, `src/craft.py`, `src/blend.py`, `src/verify.py`). Builds refuse to overwrite an existing `.blend`; caches are written to `*.work` and atomically renamed with retries.
- **Author facades in wall-local `(u, d, z)`** (`src/craft.py` `Wall`): u along the wall, d outward to the street, z above datum; walk shapely rings CCW so positive d always faces the street. Seed every element from a stable hash of its name/bounds (`rng('masonry', mesh, a, b, z0)`) so rebuilds are identical.
- **Coursed masonry** (`src/stone.py`): substrate solid cut through all openings, recessed mortar plane, stones clipped to the wall skin with 2–5.5 mm joints, gaussian tone per stone, ~1.6 % repair stones, age rising toward the ground; only the lowest ~6 m get full bevelled/tilted blocks, upper courses use a cheap 2-face relief. Mouldings are profile sweeps (string, belt, cornice, drip, ledge) in metres.
- **Per-face `Quarry` (tone) and `Patina` (age) float attributes** drive material variation instead of per-stone materials or vertex-colour bloat; keep a `Meters` UV layer for world-scale tiling.
- **Weathering atlas from geometry** (`src/weather.py`): runoff masks per zone in an 8192² RGB atlas — head-of-wall shelter, deposits under sills/ledges, streaks under downpipes, a row-by-row gravity pass with lateral spread, foot damp — returned as a UV closure per wall.
- **Wet ground** (`src/roadsurface.py`, `src/rainbed.py`): roughness, Coat Weight (~0.19–0.92), Coat Roughness (0.43→0.14 across the puddle border), Coat IOR 1.334 and the Coat Normal are all driven by a wet mask from the road height field; inside puddles the coat normal is flattened ("fill depressions to water table") and base colour darkens with wetness. Puddles are real millimetre-thin meshes (1.5–3.4 mm) with metres-to-edge stored in UV so film depth fades from the rim; crack seals and tar seams are nested ribbons at 1.2–1.8 mm.
- **Lighting**: HDRI rotated to taste, visible sky (Background 3.38) and ambient (0.847) split by `Light Path → Is Camera Ray`, warm camera balance multiply; AgX Medium High Contrast, exposure 0.55; Blackman-Harris filter 1.25; 16-bit PNG for ≥96 spp.
- **Cameras**: `eye()` helper with `shift_y` to correct verticals like a shift lens, per-plate aspect stored on the camera, DOF focus = distance to target.
- **Verification**: `src/verify.py` reopens the packed file and asserts per-scene lens/focus/f-stop against a manifest, packed-asset completeness, sound hash and motion pose drift (<0.025 m), writing a SHA-256 receipt JSON.
- **Geodata**: OSM + LiDAR (50 cm DSM/DTM) projected into a heading-aligned local metric frame with pyproj (`src/geography.py`) when a real place must be matched; otherwise hand-authored metric layouts are fine.
- **Beyond textures — the realism stack** (details in `references/edinburgh-distilled.md` §9):
  - *Geometry follows real architecture*: openings with 0.2–0.4 m reveals, sills/lintels, moulding sweeps, parapets, gables, chimneys, lead/slate roofs, downpipes, shopfronts with modelled interiors, street furniture, people, vehicles. Flat-shaded stone faces vs smooth-shaded pipes/handrails; Bevel modifier with hardened normals; full blocks only below ~6.4 m, cheap 2-face relief above.
  - *Weathering from the building*: washed-vs-sheltered stone contrast — soot in rain shadows, algae on ledges, oxide runs under ironwork, coal dust in recesses, AO-driven carbon under projections, grime rising near the ground.
  - *Layered material response*: Fresnel × Transparent glass so rooms show through, with wavy-glass + rain-rivulet bump and dirt-driven roughness; paint with broken varnish and peeling-timber bleed; bronze patina driving colour, metallic and roughness; wet steps with a film mask driving albedo, roughness and coat.
  - *Sculpted light*: rotate/gamma/tint the HDRI, mix a second sky for cloud banks, aim a Sun lamp to match the sky break (soft 16–28° angle), split visible sky from ambient with Is Camera Ray; 12 named weather stocks with per-plate exposure.
  - *Atmosphere and grade*: Mist pass for aerial perspective instead of world volume; restrained ColorBalance (cool daylight, warm practicals) + Glare Bloom threshold 1.35–1.52, strength 0.09–0.15; OIDN with albedo+normal passes, adaptive threshold ~0.01, Blackman-Harris 1.33, 16-bit PNG.
  - *Camera and composition*: one shared world, 14 plates with real lenses (24–48 mm), portrait/landscape gates, shift_y, DOF focus on subject; foreground story props (puddles, litter, bikes, buses, umbrellas).
  - *Film finish*: shutter-angle blending + grain for motion (shutter.c, finish.py); stills are native Cycles.
- **Where to look**: `docs/prompt.md` and `docs/process.md` (direction + 90-round log), `tools/build.py` (28-part pipeline), `src/craft.py` → `src/blend.py` (cache records → Blender), `src/stone.py` / `src/weather.py` (masonry + runoff), `src/finishes.py` / `src/roadsurface.py` / `src/rainbed.py` (node DSL + wet road + glass/paint/bronze), `src/lens.py` / `src/lightprint.py` / `src/printroom.py` (cameras, weather stocks, compositor, Cycles), `src/verify.py` (reopen assertions).

## Reference project: TreeGen Studio (fetched on first run)

The **TreeGen Studio v2.33.0** project (SamG-Coder/ProcThreeTree, MIT) is **not stored in this skill**: on first use run `node scripts/fetch-references.mjs treegen` — it downloads the upstream source repo at commit `00129e3` plus the official **TreeGen-Engines** kit into `references/treegen-studio/`: offline Studio (`dist/TreeGen.html`, WebGL2; also the repo's built `index.html`), a Node recipe→tree generator (`dist/blender/generator.cjs`), a 2058-species list (`dist/blender/species.json`, incl. Japanese Maple / Red Maple / Cedar / Cherry), the Blender add-on (`plugins/blender/treegen.py`, Blender 4.3+, verified on 5.2.2), a loopback bridge (`scripts/bridge.js`), engine plugins, full source (`src/`, `editor/`, `test/`, `examples/`) and docs with 10 editable tutorial recipes (`docs/files/trees/*.json`). It covers not only trees but also **shrubs, conifers, palms, grasses and meadows** (presets include Spring meadow, Mown lawn, Dry pasture, Coastal tussock, Tall prairie, Wetland sedge, Forest floor, Alpine heath), **flowers, ferns, ivy/climbers** (English Ivy, Boston Ivy, Virginia Creeper, Star Jasmine, Bougainvillea, Trailing Petunia, Ivy Geranium…) **and rocks**. Reusable patterns are distilled in `references/treegen-distilled.md`. The folder is the official kit, not the full source repo — see `references/treegen-studio/INDEX.md`.

**Default rule: unless the task has a special requirement, generate all vegetation with TreeGen first — trees, shrubs, palms, conifers, grasses/meadow ground cover, flowers, ferns, ivy/climbers** (and rocks where it fits the kit's presets). Special requirements that justify hand-rolling a generator or using another asset: an art-directed silhouette that must match a specific reference composition, a very small triangle/overdraw budget, a pipeline that must stay 100 % script-generated with no external kit, or an existing approved asset the user wants edited. Otherwise do not hand-roll leaf-card trees, grass blades or flower geometry from primitives — start from a TreeGen recipe/species/preset (bark, leaf cards, textures, LODs, wind weights and collision come with it).

- **No-browser agent pipeline (verified):** `node dist/blender/generator.cjs out.ptt docs/files/trees/silver-birch.json` (1.25 s) → `blender -b --factory-startup --python-exit-code 1 --python plugins/blender/treegen.py -- out.ptt out.blend` (4.8 s) gives `bark_LOD0` + `leaf_LOD0` meshes with packed maps. Recipes are plain JSON (`species`, `height`, `leafSize`, `bark`, `leaf`, `shape`, `branches`, `seed`…); copy one, edit, regenerate.
- **Interactive:** install `plugins/blender/treegen.py` as an add-on, set its *Engine kit folder* to the kit root (the folder with `scripts/` and `dist/`), start the bridge (`node scripts/bridge.js` or the add-on's *Start the Studio bridge with Blender*), open **exactly `http://127.0.0.1:47831/blender`** (the bare host or a trailing slash returns 403 — Chromium shows it as “127.0.0.1 拒绝访问 / 你没有查看此页面的权限”), then Blender `N → TreeGen → Import current tree`. One Studio tab per editor; a `file://` Studio tab cannot use the bridge.
- **Exports:** `.treegen` (engine plugins + Blender import; 1–6 mesh levels, tint, ORM maps, wind, capsules), `-nanite.treegen` (Unreal), PTT1 (single mesh level), GLB/FBX/OBJ ZIP/USDZ/PLY. Blender always receives static meshes (wind weights in the `Tree wind` attribute).
- **Reference matching (v2.33):** Studio *Draw branches* (`B`) → Picture / Heat map / Match colours / Crown shape: Picture; agent tools `treegen_reference`, `treegen_draw`, `treegen_card`.
- **Fallback (only for the special requirements above):** when a bespoke silhouette, a tiny budget or a fully script-generated pipeline matters more than species fidelity, hand-rolled layered card generators (Kiyomizu-dera / Windpost style) still apply — see the vegetation checklist below.

## Reference tool: Humanoit (character editor, fetched on first run)

**Humanoit** (azakhary/humanoit, v1.7.0, MIT code and docs) is an open-source browser 3D character editor: body/face controls, strand-based hair grooming, pattern garments with cloth simulation, animation library, and export to rigged GLB, game-ready GLB, VRM 1.0/0.0, OBJ, material maps and character sheets. It is **not stored in this skill**: on first use run `node scripts/fetch-references.mjs humanoit` — it downloads the complete upstream repository at commit `9590657` into `references/humanoit/` (`src/`, `public/`, `docs/`, 12 character skills, `mcp/`, tests, scripts, services, companion, root project files). `public/` binaries/artwork and the character data stay local and are not redistributed (see `references/humanoit/INDEX.md` and `LICENSES.md`). Transferable craft is distilled in `references/humanoit-distilled.md`.

- **Use it as a character source/tool, not a library**: when a task needs a rigged, clothed, haired humanoid as GLB/VRM, Humanoit (like VRoid/Quaternius) beats building from primitives. After fetching, run it from `references/humanoit/`: `npm ci`, `npm run setup:local`, `npm run dev` → `http://localhost:5848` (Node 22.12+, desktop Chrome/Edge; `setup:local` accepts publisher terms and downloads ~83 MB of character data; cloth/photo-hair solving needs Companion, the browser preview does not). Keep projects and exports private.
- **Licence**: MIT covers code, docs and three Soft Porcelain maps only — character models, rigs, textures, exports and MetaHuman imports carry Epic/other terms; VRM export is author-only, noncommercial, no redistribution. Never copy character data or exports into this skill or ship them as ours.
- **Likeness discipline** (works in any editor): define the acceptance test first (still / editable / posed / moving / library); give each reference a job; reproduce the complaint on the assembled character as location + visible difference; match lens, framing, light and pose; the test is "could a viewer pick the original from a lineup by the same few distinctive details?" — a convincing stranger fails. Compare one suspect layer at a time and restore the whole checkpoint between probes.
- **Hair**: thumbnail silhouette first (recognizable with no highlights or strands), then mass in two views (front + profile overlays aligned on fixed facial landmarks), then locks by named groups, then colour/shadow/direction, then motion shake test. Never resize the hair to make an overlay agree.
- **Face/body/garments**: fix small contour errors with dense soft-masked offsets; fit geometry and scan relief together; isolate caster/material/surface before smoothing a dent or stepped shadow; read garment measurements from the evaluated model; check narrow skirts below the hips and wide poses when a garment has its own skin weights.
- **Engine export**: GLB base colour already carries local shading (the material-maps ZIP does not); skin needs an SSS profile; eyes need clear coat/transmission or a shader; hair cards multiply base colour × `COLOR_0` and are double-sided; Unreal flips normal green, Godot must enable `COLOR_0` as albedo; masked-hair cutoffs 0.24 (cards) / 0.47 (volume). Details and the full channel table: `references/humanoit-distilled.md` §6 and `references/humanoit/docs/game-engines.md`.

## Reference skill: anime-pilot (anime / cel-shaded character in code)

The engine-agnostic **anime-character-in-code** skill from andrewtdiz/anime-pilot (MIT; branch `mainline`, commit `acd77b1`; Clay Engine demo character with 253k triangles built from number tables) is **not stored in this skill**: run `node scripts/fetch-references.mjs anime-pilot` to download the complete upstream repo at commit `acd77b1` into `references/anime-pilot/` — skill files (`SKILL.md`, `references/iterate|shading|face|body|clay.md`, `scripts/compare.py`, copied from `.claude/skills/anime-character-in-code/` to the folder root), the MIT Clay project at the folder root (`clay.json`, `models/*.ts`, `src/`, `main.ts`, `tools/`, `tests/`, `assets/textures/`), `docs/` stills, and `prompt/` reference drawings (not MIT — fetched from upstream for local use only, do not redistribute). The Clay CLI is not included. Use it when a character is **stylized anime / cel-shaded and built in code**; for a finished realistic/anime humanoid from professional assets use VRoid/Quaternius or Humanoit instead.

- **The loop**: measure a drawing (front/side/back flat views + a head turnaround — not one pretty perspective picture) → write the measurements as named number tables in metres → compute every part from them → change the number that is wrong (numerically, from the tables). Only when the human asks for renders: render headless → overlay the render on the drawing → change the number that is wrong. `python references/anime-pilot/scripts/compare.py measure ref.png --height 1.70` gives width per height; `overlay ref.png render.png out.png` diffs silhouettes (cyan = drawing only, red = render only, grey = agree); `sheet` makes labelled before/after/turnaround sheets. Every number has a name and a source; change one thing per round; when unsure, compare values numerically (or, if renders were requested, render five values side by side).
- **Build order**: references → number tables (the render-compare loop only when the human asks for renders) → skeleton → bare body as one solid → shader (flat colour, one shade tone, outline) → head and face (get it accepted before clothes) → hair → clothes → contact shade/seams → walk and idle → springs for hair/cloth → the real scene.
- **What makes it read as anime**: drawn, not lit — flat colour with one crisp step to shade and no gradients; shade has a colour (lavender on white cloth, deep blue on black, rosy on skin; grey looks dirty); the face is a drawing on a nearly flat surface that stays lit and clean; eyes carry the character (large, layered, darker at the top, lights that slide with the view, drawn in the shader from curves so they stay sharp in close-ups); lines of one width at any distance, dark but tinted by their surroundings; big calm shapes, seams and folds drawn not modelled; nothing hovers or pokes through; never quite still (breathing, blinking, late hair/cloth).
- **Profile and eyes**: the face must change shape in profile (nose, lips, chin) — a flat front drawing extruded sideways reads wrong; eyes are shader-drawn curves plus highlights, not a texture; add blink/mood controls.
- **Rig, motion, springs**: bone names/directions follow the engine's starter mannequin so clips fit; bone weights shown as colours and checked; six paces from stroll to sprint as one short table each (speed, lean, knees, arms); hair and coat swing on springs and rest on the body.
- **Acceptance views**: head every 5–15° all round (squashed/swimming features, black strips, no nose in profile, steps under the chin); sides and back in walk and extreme poses (cloth cutting through, hair/cloth hovering, hollow knees); close-ups of hands, eyes and hems; feet at every key pose against the real floor (sinking, floating, snapping, sliding, boots folding); a slow orbit in the game's own light and camera (flicker, face lost in shadow, black clothes lost in a dark room).

## Reference skill: anime-character-studio (Blender anime/stylized character from artwork)

The Blender-native **anime-character-studio** skill (ycwdjb599-hub/anime-character-studio, MIT for the skill files only; branch `main`, commit `51093bd`; tested on Blender 5.1.2, Python 3.10+, FFmpeg) is **not stored in this skill**: run `node scripts/fetch-references.mjs anime-character-studio` to download the upstream repo at commit `51093bd` into `references/anime-character-studio/` (skill files copied from `skills/anime-character-studio/` to the folder root: `SKILL.md`, `references/{inputs,quality,craft,body,tools}.md` + `locale/{zh,en,ja,ko}.md`, `scripts/{studio,portrait,review}.py`, starter profiles, `LICENSE`, `LICENSE-SCOPE.md`; plus the repo's `docs/` and `tests/`). The repo's `docs/media/` artwork and models are not MIT — fetched from upstream for local use only, do not redistribute. Use it to build a rigged, editable stylized/anime head or full character in Blender from the user's drawings or a turnaround video; use `references/anime-pilot/` for the engine-agnostic toon-shading/eye-shader/measure-compare method.

- **Reference intake first**: say what each picture establishes and what is missing or inferred; check both sides separately; ask before generating views. With only images, offer A (send a turnaround clip), B (generate an 8–10 s head-orbit video with the supplied prompt in the locale guide), C (images only) and wait for the choice before building. A repeated character on a sheet is one person.
- **Order**: head shape first (fit width from the front, depth from the profile, eye-corner/temple/cheek/jaw turn from three-quarter views; compare the whole head including back, hair, ears; orbiting the camera must leave the base geometry still) → finish (linework, occlusion, iris, skin, hair; keep expressions working) → refine (fix the worst issue on a candidate; keep the best, roll back regressions) → verify (full 360° turn, intermediate views, loop seam, up/down views, blink/gaze/smile/talk). The visual render checks (real renders, re-rendering the same shot/neighbours/opposite side/front, view sweeps) run only when the human asks for renders; otherwise verify numerically. Head-only requests end at the head.
- **Visual targets** (`references/anime-character-studio/references/quality.md`): front 95 %, left/right 30° and 45° 90 % each, 60°/90° 85 % each, back/hair 85 %, overall finish 90 %, **floor 80 % on every key view with a reliable reference** — one obviously wrong view is not offset by other good angles. Report specific matches/differences in words; never invent a likeness score. A different-looking face, unreadable gaze, broken silhouette or sudden change during a turn is a failure.
- **Troubleshooting** (`references/anime-character-studio/references/craft.md`): registration/scale first; three-quarter problems are usually cross-sections (front and profile both pass while the diagonal does not); gaze/lids (far eye touching the face edge at 45° — check 35°/45°/55° before changing eye spacing); hair/ear overlap and clipping; skin and motion.
- **Local helpers** (optional): `python scripts/studio.py doctor`; `sample` a turnaround video into frames + contact sheet; `compare` an aligned reference/render pair (row-wise signed differences in `rows.csv`, overlay HTML — inspect the overlay before trusting numbers); `viewer` builds an HTML orbit viewer or MP4 from real render frames. `blender -b --factory-startup --disable-autoexec --python-exit-code 11 -P scripts/portrait.py -- run/study.blend --profile assets/indigo.json` makes a fresh two-bone parametric head study (Head + Neck; `Blink.L/R`, `Gaze`, `LookUp`, `Smile`, `Talk` custom props; hair `knot|double|bob|cap|none`) — a starting point, never the user's character. `review.py` reopens the `.blend` read-only and renders orthographic Cycles CPU views at given angles (`--angles`, `--tilt`, `--expressions`, `--only-orbit --orbit 192` spin, `--audit-only`) with a dependency/driver audit in `review.json`.

## Geometry checklist

- Block first: whitebox/blocking pass to lock silhouette, proportions, scale, footprint, and camera framing before detail. A bad silhouette cannot be saved by textures.
- Structure before surface, minimal units first: decompose the asset into its smallest structural units before generating geometry (see "Route card" and "Anti-shortcut route rules" in the modeling loop; playbook in `references/structure-and-clipping-playbook.md`). One primitive must never stand in for a multi-part structure — a single closed Cube as a whole house, a scaled Cone as a skirt. Split what needs independent control (walls per side, wall segments around openings, door frame/panel/handle/hinge, window frame/glass/muntins/sill, roof halves/eaves/ridge, eyes, hair, clothing, weapons); merge what does not and state why. A Cube has six faces, but it is not a building structure.
- Dimension-driven connection: place every part from computed dimensions and anchors (wall thickness, opening width/height, centre lines), not by eyeballing. Openings are truly open (wall split into left/right/top segments; a door is not pasted onto a solid wall); Booleans are a last resort. Overlaps are either eliminated or declared intentional insertions (e.g. a frame sunk 0.02–0.05 m into a wall to close gaps) with the distance stated; no large cross-penetration. Check duplicate vertices, overlapping/coincident faces and normals; verify wireframe, back and interior via data/rays (or captures only when the human asks for visual evidence) — a pretty render hides clipping.
- Bevel and subdivision come last, in order: structure → align → openings → clipping check → small bevels → check again → subdivide. Bevels and subdivision do not replace real structure, and their widths/levels must not create new intersections. Subdivision is conditional, not default: simple objects and small props stay low-poly — use 1–2 bevel segments, weighted normals and smooth shading; reserve Subsurf (1–2 levels, inside the declared triangle budget) for close-up hero curved surfaces that need it. Declare per-object triangle caps on the route card and report counts against them; a budget is an upper limit, never a face-count target.
- Author parts in a local frame — wall-local `(u, d, z)` for facades (u along the wall, d outward, z above datum), object-local for props — and seed every procedural element from a stable hash of its name/bounds (`blake2b`) so rebuilds are identical regardless of code order. Store per-face tone/age in float attributes (`Quarry`, `Patina`) rather than per-piece materials.
- Hard-surface: bevel every visible hard edge; use weighted normals / smooth shading; keep bevel width proportional to scale (small props 1–5 mm, architecture 5–20 mm); avoid raw boxes/cylinders as final hero geometry.
- Architecture: build structural logic — foundation, wall plates, roof pitch/overhang, rafters, trim, gutters, chimneys, dormers, door/window frames, joinery, stone courses. Add asymmetry and hand-cut variation.
- Organic / characters: use lofted/swept profiles, lathes, overlapping volumes, and sculpt-like forms instead of stacked spheres/cylinders. Add face, hands, clothing folds, hair/fur/beard geometry, and a clear pose/silhouette.
- Props: bevels, thickness, wear, small hardware, scale; avoid paper-thin planes and floating parts.
- Vegetation: **default to TreeGen Studio** (`references/treegen-studio/`, see the reference section above) for trees, shrubs, palms, conifers, grasses/meadows, flowers, ferns and ivy/climbers whenever no special requirement rules it out; only when one does (bespoke reference silhouette, tiny budget, 100 % script-generated pipeline, or an existing approved asset) fall back to layered branches/leaf cards, grass blade geometry or asset plants. Avoid sparse flat cone trees; use alpha cutout/double-sided leaves; vary color/scale; keep LODs. Size cards to the leaves (a 4×4 atlas cell with 8–15 leaves wants a ~0.4 m card, not 0.16 m), sample cards along real twig paths, keep 10–20 % bare twigs, and light leaves from behind with a Translucent mix — a dense blob and a bare skeleton are both card-math errors.
- Cleanup: check non-manifold edges, flipped normals, z-fighting, intersections, floating objects, origins/pivots, applied transforms, and consistent scale. Decimate/rebuild for far LOD (~30–40% of near triangles) while preserving silhouette and color read.
- Hero-scene quality floor (guide): ≥100 objects, ≥12 materials, ≥5 environment element types, procedural/tiling textures on main surfaces, micro detail on interactive parts (knurling, grip, seams, screws, lettering), random perturbation with a fixed seed, and a deliberate text-decoration/wear decision in the pre-work prompt. Object count is a floor, not a target: split real separable parts, keep continuous surfaces continuous.

## Assembly, verification and headless Blender rules

These rules prevent the most common "exploded", mis-scaled or unverifiable procedural models. Use them for every bpy build, not only complex ones. Detailed helpers are in `references/blender-assembly-checklist.md`.

### Connection planning and primitive math

- Before writing geometry code, write a **connection map** as a comment block: every joint, the two parts, which face/edge meets, and the minimum overlap (5 mm / 0.005 m). Example: `tabletop_bottom (Z=0.725) <-> leg_top (Z=0.735), overlap 0.01 m on Z`.
- Cubes: use `primitive_cube_add(size=2)` so `obj.scale = (hx, hy, hz)` is the half-extent directly. With `size=1`, scale is half of what you expect.
- Cylinders/spheres: `radius` is already the real radius; no factor-of-2 conversion.
- Directional parts (legs, beams, axles, braces, pipes, rails): build with `bmesh` from explicit start/end points and a cross-section; do not create a cylinder and rotate it with Euler angles. Euler order silently points parts along the wrong axis.
- Apply scale immediately after setting it, inside loops: `obj.scale = (...); bpy.ops.object.transform_apply(scale=True)`. Do not wait until the end; `active_object` may change.
- Derive spanning dimensions from measured neighbor bounds (`world_bounds()`), never from guessed constants. If a part must bridge A and B, measure A and B first.
- Subdivision surface (only when the route card calls for it) pulls geometry inward; overshoot target boundaries by 10–15% before applying subsurf, or use bevel for structural parts. Verify bounds after applying.
- After each part, print world-space bounds and check every joint with `check_overlap()`; fix gaps before continuing. Also check evaluated bounds for stray vertices (a single vertex metres away shows as a bar across renders).

### Transforms, modifiers and scene organization

- Preferred modifier order (bottom to top): Mirror → Array → Solidify → Boolean → Bevel → Weighted Normal → Subdivision. Keep booleans live until export prep; apply Mirror only when topology is final; never stack subsurf without support loops.
- Finalize every mesh: apply rotation/scale, set origin to geometry or base/grip, shade smooth where appropriate; audit all meshes for rotation `(0,0,0)` and scale `(1,1,1)`.
- Collections: `COL_Reference` (scale refs/orthos), `COL_Blockout` (temporary), `COL_Geo` (final), `COL_Collision` (proxies), `COL_Instances` (instances). Keep blockout separate from final geometry; do not delete blockout until silhouette is approved.
- Name objects `SM_` immediately, materials `MAT_`, collision `COL_`, textures `T_`; no `Cube.001` / `Material.001`. Use linked duplicates/collection instances for repeated elements.
- Cleanup pass: merge by distance (0.0001 m default), remove loose geometry/interior faces, recalculate outside normals, apply scale before booleans, check manifold (unless intentionally open), check triangle count vs budget.
- Curved architectural boundaries (roof hips, eaves, arches) must terminate with matching curved profile sweeps, not flat caps; check normals and Solidify direction so raised details are not buried; avoid zero-area faces.

### Component table and semantic assembly

- For a complex object, write a component table before geometry: stable IDs (`A-1`, `A-2`, `A-2.1`…), hierarchy levels, dimensions, material, edge treatment (bevel radius or explicit sharp reason), attachment method, and inset margins for embedded parts. Go deep enough that each real separable part has an entry; stop when a part is genuinely one piece.
- Paired components that are the same design are mirrored from one parameter set, not guessed twice. Different-function left/right parts are defined separately.
- Check orientation (front/up/axis), attachment contact (gravity, side-attached with host/stand-off, joint/coaxial with host/fit envelope), floating/interpenetration, and inset margins. AABB is a filter, not a conclusion; use BVH or targeted checks for coaxial assemblies and mark intentional joints so they are not reported as floating.
- Edge treatment: small handheld 1–3 mm, furniture/appliance 2–5 mm, architecture 5–20 mm, or an explicit sharp-edge reason. Use a fixed seed for placement/rotation/scale jitter.
- Scene package for multi-round projects: `build.py` / `config.py` / `materials.py` / `geometry.py` / `layout.py` / `assertions.py` / `components.json` / `inspect.py`; one-way dependencies; no magic numbers; patch one file per change. Details and modification location table: `references/scene-package-and-asset-library.md`.

### Headless execution and source protection

- Run deterministically: `blender -b -P script.py -- --output <path>`. Inspect stdout/stderr logs for `traceback|error|exception` even when the process exits 0; wrappers can hide Python failures.
- Pack external textures with `bpy.ops.file.pack_all()` (not `bpy.ops.wm.pack_all()`); avoid hardcoded absolute texture paths in the master.
- Call `depsgraph.update()` before reading evaluated meshes/derived dimensions; do not assume removed APIs such as `Mesh.calc_normals()` exist in current Blender.
- Never overwrite the master `.blend` from a generator by accident. Write to a versioned/explicit path; export from a copy; keep modifiers live in the master where practical and apply them on the export copy.
- Derive cameras from actual scene bounds, not universal coordinates; aim with `(target - camera.location).to_track_quat('-Z', 'Y')`. When rendering (human request only), check framing, horizon and occlusion (tree canopies can hide rear elevations) in the saved render.
- Blender 5.x API: `mesh.use_auto_smooth` is removed (use `shade_smooth_by_angle` / Smooth by Angle); use `mesh.corner_normals` and `mesh.normals_split_custom_set(...)`; Boolean solvers are `EXACT` / `FLOAT` / `MANIFOLD`; `material.use_nodes` is deprecated (new materials already have Principled + Output); Principled sockets are `Subsurface Weight`, `Specular IOR Level`, `Transmission Weight`, `Coat Weight`, `Sheen Weight`, `Emission Color`; transparency uses `material.surface_render_method`; EEVEE engine is `BLENDER_EEVEE`; set `image_settings.media_type` before `file_format`; AgX is default. Full table in `references/blender-5x-api-and-qa.md`.
- Prefer data APIs over operators: `bpy.data.meshes.new()` + `from_pydata()`, `bmesh.from_edit_mesh` / `update_edit_mesh`, `foreach_get` / `foreach_set`, `temp_override`, `evaluated_get` / `to_mesh`, `new_from_object`. Check `poll()`, context and `{'FINISHED'}`; reacquire references after evaluation or ID removal; find nodes by `node.type` / enabled sockets, not localized display names; check scene unit scale before assuming meters.
- Checkpoint with `bpy.ops.wm.save_as_mainfile(filepath=absolute_path, copy=True)`; never reset a user's live scene to get a clean context. For append/link, `data_from` / `data_to` are only guaranteed inside the `with` block; snapshot object names before and diff after, and assert the imported list is non-empty.
- Procedural systems: expose `seed`, test min/max parameter bounds and seeds `0`, `42`, `9999`, realize/bake before engine export, optimize after realize, document parameter ranges. Do not use procedural generation where manual hero quality is required.

## Texture, UV and material checklist

Use this as the executable checklist for layer 2. The goal is not "more maps" — it is to make every surface read at the intended viewing distance.

### UV

- One UV set for tiling textures; world-scale/consistent texel density: near hero 512–1024 px/m, far LOD 128–256 px/m. Avoid stretching.
- Align grain/direction: wood grain along planks, roof tiles/stone courses along structure, fabric weave along cloth.
- Tiling materials can use box/planar projection; unique hero surfaces (faces, painted props, decals) need proper unwrap with seams and padding.
- Add UV2 when baking AO/lightmaps or when the engine needs `occlusionTexture`/`aoMap`; keep UV0 for tiling.
- Normal maps need valid tangents: export `TANGENT` when possible, or make sure UVs are valid and the target engine generates tangents consistently. Fix degenerate UVs/zero-area faces.

### PBR maps

- BaseColor (sRGB), Normal (OpenGL +Y, Non-Color), Roughness, Metallic, AO, Emissive, Opacity.
- glTF ORM packing: R=AO, G=Roughness, B=Metallic. If AO is vertex-only, set R=1 and document it; if the engine needs `occlusionTexture`, bake AO into R.
- Detail maps: desaturated luminance detail × vertex-color palette; normal for micro relief; roughness for dry/wet/wear variation.
- Color space: BaseColor/Emissive sRGB; Normal/Roughness/Metallic/AO Non-Color/Linear. Do not gamma-correct normal maps.
- Compression: PNG or high-quality JPEG; normal maps are sensitive to JPEG artifacts.
- Resolution: near hero 2K (or 1K if budget-limited), mid 1K, far LOD 512; small props 512–1K; characters/faces 1K–2K; vegetation 512–1K. Trade GLB size for close-up quality.

### Material response

- Principled/glTF PBR: Base Color × vertex color × AO; Metallic only for true metals; Roughness varies per material and with wear.
- Roughness/metallic starting points: wood 0.6–0.85/0; bark 0.8–0.95/0; roof tile 0.65–0.85/0; stone 0.75–0.95/0; ground 0.85–0.95/0; leaf 0.6–0.8/0; metal 0.35–0.55/0.8–1.0; brass 0.25–0.35/1.0; glass 0.05/0 with alpha 0.2; ceramic 0.3–0.4; cloth 0.9; clay 0.55; fur 0.95; leather 0.55–0.65.
- Vertex color: palette tint × baked AO; add subtle hue/value variation. Store edge-wear/curvature masks in vertex alpha or a second color attribute if the engine shader can use them.
- Macro variation: moss, soot, water stains, dust, mud, edge wear, wood knots, stone grime. Use vertex-color masks, tiling masks, or small decal meshes; avoid z-fighting. For stone/plaster elevations, generate a runoff mask from geometry (shelter at the head of the wall, deposits under sills, streaks under downpipes, a gravity drip pass, foot damp) instead of hand-painted noise; see `references/edinburgh-distilled.md` §4.
- Wet ground: drive Roughness, Coat Weight (~0.19–0.92), Coat Roughness (0.43→0.14 across the puddle border), Coat IOR 1.334 and Coat Normal from a wet mask taken off the surface height field; inside puddles flatten the coat normal (water fills the depressions) and darken albedo with wetness. Real puddles can be millimetre-thin meshes (1.5–3.4 mm) with metres-to-edge stored in UV so the film fades from the rim. See `references/edinburgh-distilled.md` §5.
- Glass/emissive: alpha blend is the safest; use transmission only if the target engine supports it; emissive for windows/lanterns with bloom, not over-bright. For close-up Cycles windows, mix a Fresnel (IOR 1.7) × Transparent BSDF with the Principled surface so a modelled room shows behind the pane; add wavy-glass and rain-rivulet bump and let rivulet noise drive roughness (0.05–0.16) and a little dirt (Edinburgh `finishes.glass`).
- Normal strength: stone/bark 0.8–1.0; wood 0.5–0.8; roof tiles 0.15–0.3 when geometry already has tile relief; clay/fur/leather 0.2–0.5 micro noise.

### Material verification

- Inspect under neutral light and a grazing highlight; rotate the light across embossed detail to catch an inverted normal channel. Check at actual size for sparkles, stretched grain at seams and lost lettering.
- Start from a physical feature size: if a 100 mm patch spans 500 pixels, a 0.4 mm grain is only two pixels wide; finer bumps turn into noise or disappear under denoising. Separate broad roughness variation from fine relief; keep high contrast out of the color channel unless it is visible in the real finish.
- Decide where handling/contact/weather changes the finish; preserve clean areas between worn edges. On painted metal, keep paint dielectric and expose metal only in the chips.
- Test transparency over light and dark backgrounds; check exported alpha mode/cutoff in the target. For a thin glass cover over detail, lower Specular IOR Level (~0.15–0.25) so Fresnel reflection does not wash out the interior.
- Principled has no direct AO input; avoid multiplying AO into an albedo that will receive physical lighting. If a file is used both as color and data, use independent image IDs. ORM/ARM is Non-Color: R=AO, G=Roughness, B=Metallic.
- Glass/liquids use Transmission Weight + IOR and a closed mesh for volume; Coat Weight/Coat Roughness for a distinct top layer; Sheen for fibers; Subsurface Scale depends on object scale. Displacement uses source-specific midlevel/scale; `both` needs adequate tessellation in Cycles.
- For glTF use expected metallic-roughness channels; Unity often expects smoothness in alpha; Roblox SurfaceAppearance uses separate maps. Procedural math or a shader-side green flip may need baking to portable image data. Reopen the result and check textures on the mesh, including seams and mip levels.

### Per model type

| Model type | UV / texture priority | Material / AO priority |
| --- | --- | --- |
| Architecture / buildings | World-scale tiling UV; grain aligned; 2K hero roof/wood/stone, 512 far; macro moss/soot/water stains | Vertex AO + optional UV2 AO; roughness variation; roof normal low if geometry has tiles |
| Props / hard-surface | Unique unwrap for painted/hero props; 1K–2K; edge wear/decals | Metallic/roughness contrast; bevel + weighted normals; AO texture for hero props |
| Characters / creatures | Proper unwrap for face/body/clothing; 1K–2K face, 1K body; micro normal for skin/fur/leather/fabric | Roughness variation; vertex AO for crevices; fur/beard geometry + micro normal; avoid flat plastic |
| Vegetation | Tiling leaf/bark/grass; 512–1K; alpha cutout if needed | Double-sided; roughness high; vertex color variation; AO excluded or light |
| Vehicles / mechanical | Unique unwrap for panels/decals; 1K–2K; scratches/grime | Metal/roughness contrast; edge wear; AO texture for crevices |
| Far LOD | 512 textures; simplified UV; no unique decals | Vertex AO; fewer materials if possible; keep silhouette and color read |

### Engine notes

- Three.js: `MeshStandardMaterial` + `vertexColors` + `aoMap` (needs uv2) + `normalMap` + `roughnessMap` + `metalnessMap` + `envMap`/PMREM + ACES tone mapping + SSAO/Bloom.
- Unity URP: Lit/Shader Graph with vertex color, normal, metallic/smoothness, AO; reflection probes; post-processing.
- Unreal: material instances with vertex color, normal, roughness, AO; Lumen/reflection captures; post-process.
- When renders/engine checks are requested, always check the final asset in the target engine; a flat viewport or one Blender render is not enough.

## Characters and creatures

- Realistic/anime humanoids: do not build from primitives; start from VRoid/Quaternius assets and modify (proportions, outfit, hair, materials, pose). Humanoit (`references/humanoit/`, distilled in `references/humanoit-distilled.md`) is a third source when the result must be a rigged, clothed, haired humanoid as GLB/VRM — it also supplies the likeness-comparison method and the engine material table used below.
- Likeness and hair checks (from Humanoit): judge from thumbnail silhouette first (hair recognizable with no highlights or strands); compare against the original at normal scale and on the weakest crop, asking whether a viewer could pick the original from a lineup by the same few distinctive details; align front and profile overlays on fixed facial landmarks and never resize the hair to make the overlay agree.
- Stylized / stop-motion / clay / creature characters: procedural bpy is viable, but treat it as sculpting — use loft/sweep/lathe, overlapping volumes, bevels, asymmetry, and handcrafted seams; avoid raw sphere/cylinder assembly.
- Anime / cel-shaded humanoid built in code: follow `references/anime-pilot/` — measure drawings into named number tables, compute every part, two-tone toon with coloured shade and one-width outline, shader-drawn eyes, profile-aware face, spring hair/cloth; the headless render + `compare.py` overlay loop and the acceptance views (head every 5–15°, sides/back in motion, hands/eyes/hems, feet on the floor, orbit in the real light) run only when the human asks for renders.
- Anime / stylized head or character in Blender from the user's artwork or turnaround video: follow `references/anime-character-studio/` — reference intake (A clip / B generated orbit video / C images only), head shape → finish → refine → verify a full 360° turn, 80 % floor per reliable view, `studio.py` / `portrait.py` / `review.py` helpers; report visual and technical results separately.
- Proportions: realistic adult 7.5–8 heads; stylized 4–6 heads; heroic 8–9 heads. Block proportions before facial detail.
- Edge loops for deformation: concentric loops around eyes; 3-loop minimum around mouth; jaw loop; deltoid loop at shoulders; 3-loop pinching pattern at elbows/knees; hip loop. Quad-dominant on deformation zones; no poles on primary deformation areas; even edge length in face/neck/joints.
- Clothing: model body first or use a mannequin; duplicate body faces for clothing base; solidify/extrude for thickness; separate mesh (`SM_Char_<Name>_Body`, `SM_Char_<Name>_Cloth_<Piece>`); cloth does not share UVs with body; transfer weights from body. For draped garments (skirts, capes, long coats, flags), never ship a scaled cone as the garment: choose the route on the route card — direct mesh for low-poly/cartoon/far/batch, human modeling craft (cloth simulation, sculpting, hand refinement) for close-up or natural drape — and follow `references/cloth-and-garment-simulation.md`. The simulation route ends in a frozen, cleaned, clipping-checked mesh with the temporary collider deleted, never a live Cloth modifier.
- Hair: hair cards (game-realistic), strand curves (cinematic), stylized mesh (lowpoly), or sculpted + baked (hero). Match the chosen style.
- Creatures: ground even fantasy creatures in real anatomy; silhouette first; movement logic (skeleton supports intended motion); muscle flow (origin→insertion, compressed flexed areas, stretched extended areas, soft fat transitions); plan joints and range of motion before surface modeling. Quadruped: shoulder hump, haunches, dog/horse reference. Surface detail tiers: primary mass → secondary muscle groups → tertiary skin folds/veins → micro scales/pores/scars baked to normal. Hybrid bio/mech: separate `SM_Creature_Bio` and `SM_Creature_Mech`; hard-surface joints at transitions; mechanical parts use constraints, organic uses weights.
- Checklist: silhouette and pose read at 3/4 and close-up; head/body ratio; face (eyes, brows, nose, mouth/beard); hands and feet; hair/fur/beard/clothing layers; material separation (skin, cloth, fur, leather, metal); AO in crevices; micro normal/roughness; no flat plastic look.
- Give each character a clear role and expression; add one or two storytelling props (reins, tools, gifts) rather than clutter.
- Reference-sheet workflow: measure sheet scale from head top and ground line (mask titles/labels first); compare width per row and limb centre lines numerically from the measurements; split generators by part (head, torso, arms/hands, legs) with unique prefixes; use a licensed base head and reshape it — never build a believable face from a deformed sphere with planar-painted features; for painted faces (a render is required as image input only when the human asks for a repainted face), render a flat-lit front head, repaint with an image model, measure pupil/smile alignment, apply small local warps, project through the same frame; when the human asks for renders, review head from front, 3/4, side, below and behind after every head change, and render matched orthographic views at the sheet's own scale; export from a copy and keep provenance (sheet, base mesh license, repaint prompt/inputs, visible vs inferred features). Details in `references/character-reference-workflow.md`.
- Rigging/animation: reuse existing rigs when possible; for dioramas a static posed figure is enough; if animated, test deformation and LODs.
- When renders/engine checks are requested, check the character in the target engine at gameplay/close-up distance; a Blender render alone is not enough.

## Rigging, animation and deformation

- Only rig what moves. Static dioramas and posed figures can stay unrigged; if a character needs animation, reuse VRoid/Quaternius rigs or build a simple skeleton.
- Motion model before bone count: establish intended visible articulation before adding joints. A stylized flipper may be one shoulder-driven appendage, not a two-link human arm. Helper bones are acceptable only when they preserve intended visible behavior; reduce unwanted articulation instead of adding more joints.
- Skinning: normalize weights; max 4 influences per vertex for glTF/Unity/Unreal; no unweighted vertices; check shoulders, elbows, wrists, hips, knees, neck; test extreme poses for volume loss/candy-wrapper and clothing/hair/fur intersections.
- Bind/skin integrity: rest mesh, bone axes, inverse binds and runtime conventions agree; weights finite, nonnegative, normalized, valid indices, influence count supported by the runtime. Reload and compare rest recovery and actual posed vertices.
- Attachment integrity: continuous skin needs a real connected surface with a nonzero attachment section and blended weights; a single object name or merged buffer does not prove connectivity. Eyes, rigid accessories and deliberately modular joints may remain separate.
- Deforming render chain: surfaces, normals, outlines and shadow passes follow the same deformation after reload; multi-angle and intermediate-pose checks show no unintended detachment, severe pinching or obvious intersection in the required motion range.
- LODs: keep the same skeleton and bone names; transfer weights; test LOD1 deformation; avoid LOD popping at joints.
- Animation: check loop seams, root motion, frame rate, keyframe interpolation, foot sliding, hand/prop contact, secondary motion (cloth/hair), and NLA/action export. Test in the target engine, not only Blender. For rendered animation, use resumable frame rendering, verify continuous motion (not only contact sheets), and encode with frame-accurate tools.
- Morph targets/shape keys: keep names consistent; test combinations; check normals/tangents after deformation.
- Static/stop-motion figures: pose with an armature or direct mesh; keep silhouette readable; if multiple poses are needed, use shape keys or separate meshes rather than complex rigs.
- Preserve skins on export; static surface-color bakes may be usable, but pose-dependent self-shadow bakes are not valid for arbitrary deformation; native toon/outlines may need reconstruction in the consumer.
- Evidence tiers: report separately — (1) documentation/integrity checks, (2) rig/inverse-bind/topology/posed-vertex checks, (3) synthetic landmark replay, (4) mock capture lifecycle, (5) real detector empty-frame smoke, (6) positive fixture through real detector/controller/mapper/reloaded mesh, (7) authorized live-person/device tests, (8) user approval. Do not collapse into one pass/fail claim.
- Windpost reference: `Tools/Deepwork/rigging.py` for a mechanical rigging example; `Tools/Characters/build.sh` for the character build pipeline. Inspect before reuse; these are project-specific.

## Style notes

- Handcrafted miniature / stop-motion: slightly irregular shapes, visible seams, matte clay/felt/wood, oversized features, practical supports (brass rods/wires), warm practical lights, diorama base; avoid uniform plastic and over-smooth surfaces.
- Stylized: strong shape language, readable silhouette, limited palette, exaggerated proportions; detail supports the silhouette, not noise.
- Realistic: reference-driven proportions, PBR materials, micro detail, wear/grime, accurate lighting; avoid over-clean surfaces.
- Consistency: one palette, one bevel language, one material response family across the scene; the focal point gets the most detail, background gets less.

## Lighting and lookdev

- Pure subject/presentation card: neutral gray World (no Sky/HDRI) + three-point AREA lights with deliberately different color temperatures (warm key, neutral fill, cool rim) + AgX; dark gray low-reflection floor so the subject does not float in a void.
- Outdoor narrative: Sun + sky/HDRI with the sun on the same side as the camera; sun elevation ≥ 15° unless the brief is night. No World volume in daytime; if sky occupies > ~50% of the frame, reduce sky strength by ~30%.
- Overcast / blue-hour exteriors: rotate the HDRI to place the glow, then split visible sky from ambient with `Light Path → Is Camera Ray` (e.g. visible Background 3.4 vs ambient 0.85) and add a warm/cool multiply for camera balance. Cycles reference settings: adaptive threshold .014–.04, bounces 6 (diffuse 2 / glossy 4 / transparent 8), `sample_clamp_indirect 9`, Blackman-Harris filter width 1.25, 16-bit PNG for ≥96 spp, AgX Medium High Contrast. Use `camera.shift_y` to correct verticals like a shift lens instead of tilting the camera.
- Sculpt the sky instead of taking the HDRI as-is: rotate/scale it, lift gamma (~1.4) and tint the visible copy, mix a second sky for cloud banks, and aim a soft Sun lamp (angular diameter 16–28°) at the bright break; keep a named table of weather "stocks" (rotation, ambient gain, visible sky, exposure, sun direction/energy/colour, tint) so each shot picks a consistent look. For depth use the Mist pass (a few % toward a cool grey, e.g. 9–480 m) rather than world volume; grade gently (cool daylight lift/gamma, warm practicals gain) and keep Bloom restrained (threshold ~1.4, strength ~0.1, size ~0.55). Edinburgh: `src/lightprint.py`, `src/printroom.py`.
- Night: practical lights (lanterns, signs, windows) are the focal point; add low-energy cool fill around the whole visible scene so the rest does not collapse to black. Check mean and median (p50) together; a few hot practicals can raise the mean while most of the frame is black.
- Exposure starting bands: studio mean luma 100–170; outdoor golden 95–175; night 15–70; clipping (≥250) ≤ 0.5–1.5% area; mean/p50 gap ≤ ~18. In a human-requested render pass, calibrate with a quick low-resolution render before the full render; report actual values.
- Light energy scales with subject bounding box; do not copy absolute wattage from a small product to a building. Emitter size controls highlight shape and shadow softness. For polished metal/glass use large reflection panels and dark cards; for interiors start from openings and practicals; for characters use a broad key, gentle fill, hair separation and an eye catchlight.
- Camera: set aspect ratio before fitting; neutral product lens ~50–85 mm; longer lens flattens perspective, short lens close up exaggerates the nearest edge. Focus on the important surface; compare sharp vs depth-of-field around branding, transparent edges and small fasteners.
- Review at thumbnail size, then the most important feature at 100%; if lettering disappears under glare, change the reflected panel angle before increasing contrast; if glossy parts read as black holes, give them something bright to reflect and check for intersecting surfaces. Keep display transform consistent across variants; review dark and bright environments.
- Stylized/NPR: pick `key` bands (Cycles/EEVEE), `scene` bands (EEVEE, multiple lights/cast shadows), or Line Art illustration.

### Render-only upgrade (keep geometry, composition, camera position, animation)

Valid request pattern: "only change rendering — do not touch models, framing, camera or existing animation". Scope it explicitly: render engine, world/HDRI, lights, materials, render settings, compositor; DOF is a camera *property* so allow it when asked. What a good "render upgrade" actually does, and what the common video checklists get wrong:

- **HDRI + GI**: the biggest win if the scene has no environment light. Use a real HDR (Poly Haven CC0) as `scene.world` — for Cycles sculpt it (rotate, gamma, tint, optional second sky) as described above; keep the Sun/area lights matched to it.
- **PBR materials**: in Blender 4+/Cycles every material is already Principled BSDF; do *not* rebuild node trees blindly. Add missing inputs (roughness variation, emission, coat) and only assign normal/roughness maps to objects that have sane UVs (world-scale box projection works for procedural scenes; a "normal map on everything" produces garbage on meshes without UVs). Metals: metallic 1 only for real metals, roughness 0.3–0.55.
- **Procedural noise micro-surface**: use a noise → bump chain (scale frames: grain 100–500, stains 0.3–5, streaks anisotropic) at 0.1–2 mm bump distance; global noise everywhere reads as plastic. Do it per material family, not per object.
- **AO and contact shadows**: in Cycles AO comes from GI free of charge; a light AO node (0.15–0.30 m) multiplied into crevices or the AO pass adds contact darkening. Soft contact shadows come from **light size / sun angle** (area lights 0.5–2 m, sun 5–25°), not from a checkbox.
- **Reflections**: real reflections need correct roughness (wet 0.05–0.15, polished 0.05–0.2) and something to reflect; for interiors add reflection cards, for exteriors the HDRI does it. Screen-space/reflection probes only matter in EEVEE/real-time.
- **DOF**: camera `dof.use_dof`, focus on the subject, f/2.8–f/5.6 for people-scale, f/8+ for architecture; note this edits the camera data object (not position) — allowed when the brief says "don't move the camera".
- **AgX**: Cycles default in Blender 4/5; pick a look (Medium High Contrast / High Contrast) and exposure instead of adding contrast in post.
- **Bloom**: in Cycles it is a compositor Glare node (Bloom, threshold ~1.0–1.5, strength ~0.1–0.2, size ~0.5–0.6) — keep it subtle or neon bleeds.
- **Volumetric fog**: expensive and noisy at hero resolution (hours, fireflies) and it flattens contrast in exteriors. Prefer the **Mist pass** mixed a few % toward cool grey for aerial perspective; use real volume only for localized god-rays/interiors (Principled Volume, density 0.005–0.05, anisotropy 0.6, render with higher volume bounces). Avoid a world volume unless the brief is literally fog.
- **Subsurface scattering**: only where physically appropriate (skin, wax, jade, marble, thin leaves) and scale-aware (Subsurface Scale in metres); applying it to the whole scene is slow and looks like soap. Use Translucent BSDF for backlit leaves.
- **Denoise + samples**: enable OIDN (GPU, Albedo+Normal passes, Accurate prefilter), adaptive threshold 0.01, min 16–32 samples; 128–256 samples for finals. Set the filter (Blackman-Harris 1.25–1.35) and clamp indirect to 9–10.
- **Budget check first**: 8M-poly, 9.6k-object scenes need 10+ GB RAM and hours on CPU; test on a 25% proof before promising a full render, and report render time honestly.
- Missing from most video checklists but decisive: exposure calibration (mean/p50 bands above), a light-colour hierarchy (cool ambient vs warm practicals), a gentle compositor grade (ColorBalance lift/gamma/gain), 16-bit output, and one exposure-matched look across all shots. Inverted-hull outline ~0.002–0.006 m on human-scale applied-scale meshes; watch open seams, inside surfaces, doubled geometry and thickness varying with distance. For engine outline pass, store `NPR_OutlineNormal` as corner colors (needs UVs) and decode with `TBN × (2c − 1)`. Verify front, 3/4 and a motion sample; preserve base textures and record thresholds/shadow colors/Sun direction/outline units. Details: `references/lighting-and-lookdev.md`.

## Environment, modular kits and composition

- Modular kit grid: interior walls 2 m or 4 m modules (0.5 m sub-grid); exterior facades 4 m modules (1 m sub-grid); roads 4 m lane width; props 0.5 m free placement. Do not mix grid sizes in one kit.
- Kit piece roles: corner (2–4 variants), edge (2–3 lengths), fill (3–5 variants), door/window (2–4 types), trim (shared trim sheet). Build the minimum viable kit before hero pieces.
- Name modules `SM_Env_[Type]_[Role]_[Size]` (e.g. `SM_Env_Wall_Corner_2m`). Instance repeated modules; share a trim sheet; use one material + vertex colors for variation; don't model unseen backsides.
- Architecture scale: ceiling 2.4–3.5 m; door 2.1 × 0.9 m; window sill 0.9 m from floor; corridor ≥ 1.5 m playable width. Include a human scale reference in blockout.
- Composition: one focal point per vista; leading lines (roads, walls, light); value hierarchy; negative space between detail clusters; foreground/mid/background silhouette layers.
- Storytelling details: peeling paint (age/neglect), barricades (conflict), personal items (former inhabitants), damage patterns (event history), lighting state (occupied vs abandoned). Add a few, not clutter.
- Vegetation budgets (guide): hero tree 5k–15k tris; mid tree 2k–5k; bush 500–2k; grass 2–50 tris per blade. Use cards/alpha cutout for foliage, double-sided, vary color/scale, keep LODs.
- Cozy / wholesome mood: warm key + soft fill; rounded prop language; safe clutter = comfort; gentle palette; friendly eye height. Stop-motion/clay: matte clay/felt/wood, visible seams, slight irregularity, practical brass rods/wires, warm practical lights.

## Workflow for a new 3D task

0. **Output the pre-work prompt first — do not start modeling yet.**
   - Before any asset checks or scripts (and before any human-requested render), write a detailed pre-work prompt visible to the user in the user's language using the template below.
   - Fill it with concrete numbers, materials, triangle budgets, LOD plan, deliverables, and acceptance criteria. If the user already gave a brief, expand it into this structure and flag assumptions instead of echoing it back.
   - Include the **route card** (minimal-unit decomposition, independent vs merged parts, connection/overlap policy, per-part modeling route including direct mesh vs human modeling craft (cloth simulation, sculpting, hand refinement), per-round evidence). The route card is what stops the loop from silently falling back to the easiest big-block shortcut.
   - End with `确认后开始制作；如需调整请直接指出。` and wait for the user's confirmation. Only start work after they approve or explicitly tell you to proceed.
   - Skip this gate only for a tiny fix or when the user explicitly says to start without review; state that you are skipping it.
1. **Check existing assets first** — prefer editing existing assets over building from scratch:
   - A local asset library (VRoid characters, Quaternius outfits/animations/weapons, PolyHaven environment/HDR)
   - The Windpost project's `ArtSource/` and `Assets\Resources\Models\` for reference models
2. **Architecture / props / vegetation** — write Blender Python generator scripts (see Windpost `Tools/Architecture/`, `Tools/Botany/`), bake to GLB with vertex AO, vertex colors, and textures; export LODs. For street-scale or many-thousand-object scenes, use the Edinburgh pattern: prepare per-district geometry caches in CPython → assemble in Blender → reopen and assert (`references/edinburgh-distilled.md` §1).
3. **Characters** — see "Characters and creatures" above. Realistic humanoids: use VRoid/Quaternius assets and modify; stylized/stop-motion/creatures: procedural bpy is viable with heavy iteration.
4. **Model without rendering** — build geometry and materials, verify with data, asserts and numeric checks only, then run the score-gated modeling loop below (no renders and no screenshots while modeling; efficiency first; every round obeys its hard rules and evidence pack).
5. **Stop at modeling complete — never render automatically.** When the model scores ≥ 8, stop the loop and wait for the human. Rendering is opt-in: only when the human explicitly asks for renders (e.g. "渲染 / 出图 / 看效果"), run the render pass — write the final render-quality prompt (below) and render in the target engine — Blender Cycles/Eevee, Three.js or Unity with the lighting/post stack above — capturing screenshots and comparing with the reference before calling it done. Without that request, do not render, screenshot or start a preview; report the score and open human checks instead.

### Pre-work prompt template

```text
【开工前提示词】
资产/目标：
风格与参考：
结构：
细节：
材质与烘焙：
技术规格：
建模路线（路线卡）：
  拆分与合并：
  连接与穿插：
  布料 / 模拟路线：
  禁止的捷径：
流程与交付：
每轮证据：
验收标准：
待确认：
```

Make it specific:

- **结构** — dimensions, counts, key heights, footprint, base.
- **细节** — name the props, vegetation, wear, and handcrafted touches; say what to avoid (e.g. blocky, plastic, over-smooth).
- **材质与烘焙** — material list, which use Poly Haven CC0 tiling maps (detail/normal/ORM), vertex-color palette + baked AO, glass/glow/metal/brass response, AO ray/radius/strength.
- **建模路线（路线卡）** — minimal-unit decomposition of the hero asset; which parts stay independent objects, which merge and why; openings truly open; dimension-driven placement; intentional-insertion distances; direct mesh vs human modeling craft (cloth simulation with the recipe, sculpting, hand refinement) vs asset/modifier; the forbidden shortcuts named explicitly ("no single cube as the house", "no cone as the skirt").
- **技术规格** — near/far triangle budgets, LOD ratio, mesh/primitive layout, GLB attributes, Y-up, embedded textures, `.blend` packing and LOD visibility.
- **每轮证据** — object list/hierarchy with per-object tri counts, totals, bounds, clipping/overlap report, duplicate-vertex count, normals, material slots, `.blend` size; for simulation rounds also parameters and numeric before/after metrics. Data only: no renders and no screenshots by default — captures/renders happen only when the human explicitly asks.
- **验收标准** — proportion/intersection/material/vertex color/AO/glass/normal/LOD checks, Khronos validator result, GLB re-import numeric comparison (render comparison only when the human asks for renders), framing, plus every route-card item (no whole-block stand-ins, no undeclared clipping, openings open, interior exists).
- **待确认** — only real decisions the user should make (style strength, budget, extra formats, engine load test).

Example (abridged, forest cabin):

```text
【开工前提示词 · 森林木屋】
资产/目标：用 Blender bpy 程序化制作温馨手作微缩感的森林木屋，参考 Windpost 管线，先白模确认比例再迭代。
风格与参考：原木+红瓦暖色主调，青绿百叶/檐沟点缀；避免积木感和塑料感，保留手工切割、轻微不规则、苔藓与磨损。
结构：5.2×4.0 m 原木墙、石基、陡坡瓦顶（脊 6.25 m）、烟囱（7.0 m）、门廊、老虎窗、檐沟、椭圆底座（rx 5.35 / ry 4.95）。
细节：逐块石料/搭接瓦、门把手、花环、花箱、柴堆、木桶、“松林木屋”招牌、灯笼、常春藤、蘑菇、草丛、石头、地毯、花盆、窗帘与猫剪影。
材质与烘焙：12 种材质；7 种 Poly Haven CC0 平铺贴图（detail/normal/ORM）；Tint×AO=Col；玻璃 alpha 0.20；Glow 1.5；Metal 0.78；Brass 1.0/0.28；AO 近景 12 rays/0.95/0.58，远景 8/1.1/0.55。
技术规格：近景 8–15 万三角面，远景 LOD 30–40%；单 mesh 多 primitive；GLB 带 POSITION/NORMAL/TEXCOORD_0/COLOR_0/_AO；Y-up；贴图内嵌；.blend 打包贴图、LOD1 默认隐藏。
建模路线（路线卡）：原木逐根叠搭、石基逐块、瓦片逐片为独立可编辑部件，固定小装饰最后按材质合并并说明理由；全部按尺寸表定位，门框/石基允许 0.02–0.03 m 申报插入，其余无穿模；不用布尔；先结构→对齐→穿模检查→小倒角（5–10 mm）→再检查→细分。禁止：一个方块/圆柱加细分冒充木屋主体，禁止用贴图假装门窗。
每轮证据：物体列表与各物体面数、总顶点/三角面/材质数、重复顶点/重叠面/法线、穿模报告与故意插入表、.blend 大小（纯数据；默认不渲染、不截图，渲染/截图仅在人工要求时做）。
流程与交付：白模 → 确认比例 → 细节/材质 → AO → LOD → GLB；交付 .blend、近景/远景 GLB、README（渲染图/预览仅在人工要求时出）。
验收标准：比例/穿插/材质/顶点色/AO/玻璃/法线/LOD 自检；Khronos Validator 0 errors；GLB 回读与 .blend 一致；构图不裁切。
待确认：风格强度、面数预算、是否需要合并 GLB、是否需要 Unity/Three.js 加载测试。
```

### Route card examples (house, skirt)

```text
【路线卡 · 低模卡通房子】
拆分与合并：Floor | FrontWall_Left | FrontWall_Right | FrontWall_Top | BackWall | LeftWall | RightWall | Roof_Left | Roof_Right | Ridge | Eaves | Chimney | Steps | DoorFrame | DoorPanel | DoorHandle | DoorHinge | Peephole | WindowFrame | WindowGlass | WindowMuntin | Sill | Sash；固定装饰最后合并并写明理由；凡是要单独移动/替换/做动画的部件保持独立。
连接与穿插：wall_thickness 0.2、door 1.0×2.1、window 0.9×1.2、sill 0.9 m；所有跨度由这些数值计算；门窗真正留空（墙体拆段，不把门贴到实心墙上），不用布尔；门框故意沉入墙体 0.03 m（需申报）；其余不允许相交；变换全部应用。
流程：先最小结构单位（地板/四面墙段/门框/窗框/屋顶/台阶）→ 对齐 → 留洞 → 穿模检查 → 小倒角（0.02 m，2 段）→ 再检查 → 最后才细分。
禁止的捷径：禁止一个 Cube 当整栋房子；禁止门只是一块木板；禁止窗贴在完整墙面上；禁止用布尔代替门窗结构；禁止把所有部件合并成一个物体；禁止只给渲染图。
每轮证据：物体列表 + 每物体面数 + 顶点/三角面/材质总数；重复顶点、重叠面、法线报告；穿模报告（AABB + 三角面相交，故意插入逐条列出距离）；.blend 大小（纯数据，不渲染不截图）。
```

```text
【路线卡 · 自然垂坠长裙（近景主角）】
拆分与合并：Body（人体/人台）| SM_Char_<Name>_Cloth_Skirt（裙身）| 腰头/装饰按需独立；临时碰撞体交付前删除。
建模路线：布料模拟 —— 临时圆锥碰撞体（应用缩放、开 Collision）+ 带中心孔的环形面片（≥48 径向 × 12 圈环线，顶部一圈顶点组钉固）；Cloth 质量 10、弯曲 0.3–0.5、开自碰撞 → 逐帧跑模拟 → 选帧冻结成普通网格 → 删除碰撞体 → 修整褶皱 → 检查穿模 → 厚度/细分。
禁止的捷径：禁止直接用圆锥当裙子；禁止保留动态 Cloth 修改器；禁止把临时圆锥导出或留在交付场景。
每轮证据：参数表、冻结帧号、钉固组顶点数与权重、穿透点数、腰围/裙摆半径、褶皱数、冻结后三角面数（纯数据，不渲染不截图）。
```

## Modeling loop: score-gated, render-free (renders only on human request)

Modeling is a fast, render-free pass. Rendering is never automatic — not per round, not at completion — and is a separate pass that runs only when the human explicitly asks for renders (next section). Diagram: `assets/core-loop.png` (source `assets/core-loop.html`). Deep dives: `references/structure-and-clipping-playbook.md` (decomposition, joins, clipping/overlap policy, file hygiene) and `references/cloth-and-garment-simulation.md` (drape routes, Blender cloth recipe, failure table, numeric checks).

### Hard rules — every round and every edit

These apply to the first build and to every modification, whether human-guided or generated automatically by the loop. Restate them in every next-round prompt; a round that breaks one is invalid whatever its score.

1. **No renders — ever — unless the human explicitly asks.** No Cycles/Eevee/Workbench/Three.js/Unity renders, screenshots, viewport captures, beauty shots or preview videos: not during the modeling pass, not per round, and not automatically when the score reaches 8 or the project finishes. Rendering (including wireframe/solid screenshots) is opt-in: only run it when the human explicitly asks for a render, image or preview. Check with data, asserts, headless scripts and numeric measurements only. Efficiency first: many small verified steps beat one long render.
2. **The route card is binding.** Every round uses the approved decomposition and modeling route. Never silently downgrade to the cheapest code that "looks right": a single primitive as a whole structure (Cube house, Cone skirt), a modifier stack faking detail, or merging/removing parts to hide defects. To change route, write why in the loop log and restate the new route in the next prompt.
3. **Minimal units, dimension-driven.** Build from the smallest structural units (unit table in the playbook), place every part from computed dimensions and anchors, keep openings truly open, and state every intentional insertion with its distance. No undeclared intersections. Split only parts needing independent control; merge only with a stated reason. (`一个 Cube 有六个面，但它不是建筑结构。`)
4. **Route-matched checks are mandatory.** Solid route: duplicate vertices, overlapping/coincident faces, normals, openings, interior. Cloth/simulation route: pin group, collider penetration, hem/waist metrics, fold count, frozen mesh, collider removed, parameters recorded. Evidence pack below.
5. **The generator script is the source of truth.** Fixes go into the script and the scene is rebuilt; any interactive (MCP/hand) nudge is written back into the script. Do not hand-edit the `.blend` in a way the next rebuild erases. One coherent change set per round.
6. **No "done" without evidence.** Each round ends with the evidence pack and a numeric score. If evidence cannot be produced (script error, missing asset), stop and name the blocker — never claim completion.
7. **Log every round.** Round, score (per criterion), top defects with location and measured value, what changed, what was searched (one-line takeaway each), route changes, params/file size. The log is the evidence that the loop is converging.

### Score the built model (0–10)

Score each criterion 0–10 and report the overall as their rounded mean, always naming what is wrong and where (measured where possible), not a vague verdict:

| Criterion | What the score means |
| --- | --- |
| Silhouette & proportion | reads at 3/4, front, side, back, interior; ratios and silhouette match the brief/reference |
| Structure & editability | minimal units, clear hierarchy/naming, independent vs merged justified, openings truly open, interior exists where enterable |
| Geometric detail | bevels, courses, trims, hardware, small parts, folds/trim — real geometry, not modifier illusion |
| Connection integrity | 0 undeclared clipping/gaps; duplicates, overlapping faces, normals clean; intentional insertions listed with distance; bevel didn't add intersections |
| Material & UV readiness | slots, UVs, tiling maps, vertex color/AO plan, response families |
| Lighting readiness | normals/shading correct, emissive/glass/metal separated, framing/cameras planned |
| Export & budget readiness | triangle budget/LOD, attributes, GLB hygiene, transforms applied, cleanup done, `.blend` size and stats sane |

**Caps and invalid rounds.** A shortcut defect — one primitive standing in for a multi-part structure, a door/window pasted on a solid wall, a cone shipped as a skirt, a live simulation modifier left in the deliverable, an undeclared large penetration, or missing evidence — caps the overall at ≤ 6 and is listed as defect #1. A round that breaks a hard rule is invalid: fix the violation first, then rescore. Subjective reservations alone (e.g. fold aesthetics) do not cap the score; record them as open human checks.

### The round — automatic iteration

1. **Diagnose** from the evidence pack: order defects by severity with location and measured value; target the worst 2–4.
2. **Suggest**: per defect state component / what is wrong / what to change / target number, plus 1–2 improvements.
3. **Search**: run a web search for the exact problems (technique breakdown, reference, parameter range, known pitfalls); record one-line takeaway and source.
4. **Write the next-round prompt** with this fixed skeleton — the route card and prohibitions ride along every time, so each automatic modification obeys the rules:
   ```text
   【第 N 轮 · 自动迭代提示词】
   上一轮：总分 X（各项分：轮廓/结构/细节/连接/材质UV/光照/导出）；无效项：…
   路线卡（沿用；如换路线须写明理由）：
   本轮必修（按严重度：部件 / 位置 / 问题 / 改成什么 / 目标数值）：
   禁止的捷径：（沿用路线卡，可追加本轮新发现的捷径）
   搜索结论（技法 / 参数范围 / 常见坑）：
   本轮验收（需交的证据 + 数值门槛）：
   ```
5. **Modify and rebuild** from the generator script; if the route changed, say why in the log.
6. **Clean**: merge-by-distance only where safe, delete unused data/hidden leftovers, recalc normals, cap bevel segments and subdivision, apply unneeded modifiers; report stats before/after.
7. **Produce the evidence pack and rescore**, append the log row.
8. **Branch on the score**: `< 8` → next round automatically, no human needed; `≥ 8` → stop the loop (no automatic render pass), wait for the next requirement, and list any open human checks. **Stall rule**: if the same defect survives two rounds or the score is flat, stop nudging numbers — switch approach (different method, decomposition or measurement) via the route-change rule and search a different technique. When two routes are plausible for a part (direct mesh vs human modeling craft, split vs boolean), keep both candidates for comparison under the same rubric and record the chosen one.
9. **Real blockers only** end the automatic loop early: missing asset or credential, a destructive or spend-bearing choice, an ambiguous requirement. Subjective preferences do not: fix feasibility first, record taste questions for human review at ≥ 8.

### Evidence pack (per round, data-only — no renders, no screenshots)

- **Hierarchy & stats**: object list with names, per-object tri count, total vertices/triangles, material count/slots, `.blend` file size.
- **Geometry health**: duplicate-vertex count (state tolerance), overlapping/coincident-face count, non-manifold/boundary counts (explain intentional open sheets), normals orientation.
- **Connections**: bounds/dimensions; AABB overlap pairs and BVH triangle-overlap count per pair; table of intentional insertions `{partA, partB, distance, reason}`; opening checks (door/window span is empty, ray through), interior faces exist where enterable.
- **Captures/renders — human request only, never per round**: when the human explicitly asks for visual evidence, add wireframe front/back/side/interior, solid 3/4, close-up of the worst area, X-ray/bounds view where it reveals clipping. Without that request, do not render or screenshot; verify those views numerically (bounds, rays through openings, normals, BVH overlaps).
- **Simulation route extras**: parameter table, frozen frame, pin group vertex count and weights, penetration vertex count, waist/hem radii, fold count, frozen mesh only, collider absent, post-freeze tri count (simulation frame captures only when the human asks for renders).
- **Round metadata**: script path + hash, command, exit code, Blender version, runtime, score.

### Anti-shortcut route rules

- **Solid / architecture / props**: follow the playbook (`references/structure-and-clipping-playbook.md`) — minimal-unit table (wall segments around openings; door = frame + panel + handle + hinge; window = frame + glass + muntin + sill/sash; roof halves + eaves + ridge; steps, chimney, floor, ceiling), dimensions drive placement, no Boolean by default, bevel/subdivide last, inspect back/interior/wireframe.
- **Garments / drapery / soft goods**: choose on the route card and follow `references/cloth-and-garment-simulation.md`. Direct mesh for low-poly, cartoon, far, batch or stability; human modeling craft — cloth simulation, sculpted folds, hand refinement — for close-up heroes and natural drape. Simulation is a base, not a product: freeze to a normal mesh, delete the temporary collider, refine folds, check clipping, solidify/subdivide. Consider body collision for on-character garments; static simulation may not suit animated characters; respect game poly budgets.
- **Other craft methods** (curves, modifiers, arrays, displacement sculpting, geometry nodes): if the route card names a method, the round must actually run it; its result goes through the same evidence pack and blocking anti-shortcut caps, not just a screenshot.
- **Python vs MCP / script vs viewport**: Python/bpy generates, derives from dimensions, batches, reruns and exports; MCP (or a viewport agent) reads the scene, lists objects, inspects wireframes and selects/nudges. MCP adds eyes, not modeling judgment; a good script can still build a Cube house. Back-port accepted interactive edits into the Python script.
- **Human judgment boundary**: the human supplies the route, the criteria and the final taste check; the AI executes, measures, checks and batches. Objective checks (clipping, weights, counts, stats) belong to the loop. Subjective ones (`这个褶皱好不好看`, `这个弧度自然吗`, `布线是否适合细分`) are recorded as open human checks in the log and stop report — the loop never self-certifies taste, and never stalls below 8 on a matter of taste.

## Final render-quality prompt (only when the human asks for renders)

Do not render automatically when modeling is finished — even at score ≥ 8. Only when the human explicitly asks for renders (e.g. "渲染 / 出图 / 看效果"), write a **"render at full quality" prompt** tailored to this specific project — a separate pass that spends time and GPU on perceived quality. Choose what fits the scene; examples:

- **Physical water**: planar or ray-traced reflections, refraction, absorption, foam, ripples, wet-puddle films on ground, rain streaks on glass.
- **Atmosphere**: volumetric mist/fog, light shafts (Tyndall effect), dust motes, bloom/halos around bright lights, haze layers, sun/sky scattering.
- **Surfaces**: full-resolution textures and materials, roughness variation, clear coat, normal detail, decals, wear and weathering.
- **Lighting**: HDRI + sun/sky, bounced light, practical light sources, soft shadows, emissive signs, correct exposure and white balance.
- **Camera and post**: depth of field, motion blur, lens distortion/vignette, film grain, color grading, glare.

Write the prompt so another agent or render pass can run it directly: scene/project path, camera list, target resolution and sample count, the exact effects and parameters to enable, and the acceptance check (what must be visible). Run it or hand it off as the human asked; the modeling loop never switches to rendering on its own. If the human has not asked for renders, stop at modeling complete and report that renders are available on request.

## Image and reference input workflow

- Prefer direct image inspection over a prose-only translation. Look at the image for silhouette, proportions, material zones, lighting, camera angle and visible vs hidden parts; then write a structured modeling brief (component table, dimensions/ratios, materials, edge treatment, attachment) rather than a vague description.
- Multi-view/reference sheet: measure scale from landmarks (head top/ground line, known dimension), mask labels/borders, compare silhouette width per row and limb centre lines numerically from the measurements; render matched orthographic views and overlay them on the reference only when the human asks for renders. See `references/character-reference-workflow.md`.
- Single perspective image: estimate camera/focal length/vanishing points; use any known dimension to set scale; mark hidden sides, back faces and occluded parts as inferred, not canonical. Do not claim exact dimensional fidelity from one stylized image.
- If the model/agent cannot see images, use a vision model to produce a structured description plus measurements/landmarks; treat it as lossy and ask for more views or known dimensions when precision matters. Do not rely on a single caption for geometry.
- Automatic image-to-3D (photogrammetry/COLMAP for real objects; AI image-to-3D such as TripoSR/Hunyuan3D/Meshy for a rough base) can produce a starting mesh, but expect cleanup/retopo/UV/material work; it is not a substitute for hard-surface/architecture precision or for a licensed base mesh.
- In Blender, load the reference as an image empty/background or camera background, match the camera and render an overlay only when the human asks for renders (otherwise compare dimensions/landmarks numerically), and keep the reference out of the final export unless it is a deliberate decal. For characters, use a licensed base head + projected repaint rather than a deformed sphere; for architecture/props, use the image for proportions/art direction and build procedural geometry.
- State clearly what came from the image vs what was inferred; keep the reference source/license in the manifest.

## QA, export and performance

### QA checklist

- Geometry: non-manifold, flipped normals, z-fighting, intersections, floating parts, scale/origin, bounding box, triangle count, LOD ratio.
- Materials/textures: missing textures, color space, alpha/double-sided, metallic/roughness, UV stretch, tangents, texture resolution, packed images.
- GLB: Khronos glTF Validator 0 errors; expected attributes (POSITION/NORMAL/TEXCOORD_0/COLOR_0, optional TANGENT/_AO); primitive/material count; embedded textures; Y-up; node transforms; file size; LODs; naming.
- Renders (only in a human-requested render pass): front, 3/4, close-up, far LOD; framing/no cutoffs; exposure; noise/denoise; contact shadows; background; composition.
- Engine: load in Three.js/Unity/Unreal; check vertex colors, AO, normal maps, transparency sorting, shadows, post-processing, performance.
- QA profiles: `game` (evaluated topology/contact, UVs, weights, scale, materials), `render` (visual problems/missing materials), `print` (closed shells, no open boundaries/wire edges/degenerate faces), `roblox` (per-mesh budget, closed topology, one in-range UV set, no n-gons, influence limits). Inspect one coherent asset at a time; exclude high-poly sources, cages, cutters and alternate LODs. `ok` = execution, `pass` = acceptance. Report concrete defects by object, measured size or triangle count, supported exceptions and residual uncertainty; rerun on the saved result. Details: `references/blender-5x-api-and-qa.md`.
- Reopen receipt: after saving the master, open it again in a fresh Blender process and assert object/mesh/polygon/material floors, every file-backed asset packed, no linked libraries, engine/units, and per-camera lens/focus/f-stop/resolution against the manifest; write the result plus the `.blend` SHA-256 to a JSON log. Pattern: `references/edinburgh-through-the-lens/src/verify.py`.

### LOD pipeline

| LOD | Tris vs LOD0 | Keep | Screen-size starter (UE-like) |
| --- | --- | --- | --- |
| LOD0 | 100% | Full detail | 1.0–0.5 |
| LOD1 | 40–60% | Major forms | 0.5–0.25 |
| LOD2 | 15–30% | Silhouette | 0.25–0.1 |
| LOD3 | 5–10% | Blob/impostor candidate | 0.1–0.0 |

- Generate LOD1..N only after LOD0 is approved; keep LOD0 as source of truth. Methods: planar/collapse decimate for props; manual retopo for hero characters/vehicles; delete interiors/small parts for buildings/vehicles; bake normals from LOD0 when detail moves to texture.
- Validate: silhouette matches at intended distance; no major holes/inverted normals; UVs still valid or rebaked; material slots consistent across LODs; vertex colors/UVs needed by shader preserved; LOD transitions planned.
- Naming: `SM_Asset_LOD0`, `SM_Asset_LOD1`, ...; collection `COL_LODs_<Asset>`; GLB `<Asset>_LOD1.glb`. Do not blind-decimate until unrecognizable; do not change material slot counts across LODs without reason.
- Full table and generation methods: `references/lod-export-matrix.md`.

### Export verification matrix

Pre-export gate: QA/optimization pass, transforms applied, textures packed, LOD visibility correct, no cameras/lights in export selection, collision separated, export from a copy.

| Check | Method |
| --- | --- |
| Scale | Measure a known dimension in the target engine (confirm m vs cm; Unreal uses cm) |
| Pivot | Verify floor contact / grip point / origin at base center |
| Forward axis | Compare to engine convention; document it |
| Normals | Check shading in engine; no flipped faces; tangents valid if exported |
| Materials | Verify slot count, texture color spaces, alpha/double-sided, vertex colors |
| Animation | Play action in engine; check loop seams, root motion, foot/prop contact |
| Collision | Import `COL_` mesh separately; test player capsule/stairs/doors |
| LODs | Check transitions, popping, material consistency, skeleton/bone names |

- Format choice: FBX for Unreal/legacy Unity/animation; glTF/GLB for web/Godot/modern Unity; OBJ for static interchange; USD for pipelines/VFX; Alembic for caches.
- FBX game defaults: scale 1.0, apply scalings FBX All, forward -Z, up Y, apply unit ON, mesh ON, armature ON if rigged, bake animation ON if animated, path mode Copy (embed textures). Confirm in target engine.
- glTF/GLB: selected objects, +Y up, embedded textures, Draco only if engine supports; export active vertex color as `COLOR_0`, raw AO as `_AO` if needed; export tangents only when UVs are valid.
- Collision export: separate render/collision; simple convex/box; `SM_Asset_COL` or `COL_<Asset>_<Part>`; no materials; apply transforms.
- Animation export: one action per file or document action list; 30 fps default; bake constraints; armature + skinned mesh in same file; no unapplied scale on rig.
- Batch/modular kits: select export collection; consistent origin per module type; document grid snap points.
- Re-import verification: compare dimensions/center/max-tris/max-materials; `--require uv materials` checks layer and face assignment presence; `uv01` checks active UV set finite within 0–1 and no collapsed UV triangles; `skin` needs an armature and nonzero deform weight; `morphs` needs a non-Basis key; `animation` needs a keyed action. A rest-pose check can conceal swapped weights — include a bent joint and an active facial expression; for motion compare sampled poses (`--frames 1-25 --track-vertices --position-tol 0.0001`), read `worst_frame`/`max_error_m`, and report the checked file, counts, tolerance, actual dimensions, failed requirements and importer used. When only Blender was tested, leave engine acceptance open. Details: `references/blender-5x-api-and-qa.md`.
- Delivery doc template: format, scale, forward axis, file list, import notes, validation date/result. Full template in `references/lod-export-matrix.md`.

### Export checklist (Blender → GLB)

- Apply transforms/modifiers; pack textures; keep LOD collections hidden in `.blend`; unhide only for export; export active vertex color as `COLOR_0`; keep raw AO as `_AO` if needed; export tangents when valid; Y-up; embed textures; exclude cameras/lights.
- Re-import the GLB into a fresh scene and compare numerically; render a comparison only when the human asks for renders; run Khronos validator and `gltf-transform inspect`.
- Keep generator scripts, seeds, texture manifest, README/QA notes with the asset.

### Performance

- Budgets (upper limits, not targets): hero building 100k–225k near, far LOD 30–40%; complex hero props 30k–45k; simple props ~0.5k–5k; characters/creatures sized to screen importance. Do not inflate a simple object to hit a budget.
- Draw calls: merge by material; keep material count reasonable; use vertex colors/atlases instead of many unique materials.
- Textures: 2K hero, 1K mid, 512 far; pack ORM; avoid 4K on small props; compress (JPEG/PNG/WebP/KTX2) and consider Draco for geometry.
- Alpha: minimize overdraw; use alpha cutout for foliage, alpha blend only for glass; sort transparent objects.
- LODs: preserve silhouette/color; test popping; use instancing for repeated props/vegetation.
- Platform planning budgets (prop tris / character tris / materials / texture edge): mobile 3k / 15k / 2 / 1024; web 10k / 30k / 2 / 2048; vr 10k / 40k / 3 / 2048; console 30k / 80k / 4 / 4096; pc 50k / 150k / 6 / 4096. Use project budgets when available.
- Identify the limiting resource before modifying topology: fill rate, material switches or texture memory can dominate a low-triangle mesh. RGBA8 + mipmaps ≈ 5.3 MiB at 1024², 21.3 MiB at 2048², 85.3 MiB at 4096². Merge nearby static pieces when they share materials and visibility; keep independently culled areas separate; inspect post-export vertex counts for splits. Details: `references/blender-5x-api-and-qa.md`.

## Engine material examples

### glTF → engine mapping

| glTF | Three.js | Unity URP | Unreal |
| --- | --- | --- | --- |
| baseColorTexture | `map` | Base Map | Base Color |
| normalTexture | `normalMap` | Normal Map | Normal |
| metallicRoughnessTexture | `roughnessMap` + `metalnessMap` | Metallic/Smoothness | Roughness/Metallic |
| occlusionTexture | `aoMap` (needs uv2/uv1) | Ambient Occlusion | Ambient Occlusion |
| emissiveTexture | `emissiveMap` | Emission | Emissive |
| COLOR_0 | `vertexColors: true` | Vertex Color node | Vertex Color |
| alphaMode BLEND/MASK | `transparent` / `alphaTest` | Surface Type / Alpha Clip | Blend Mode / Mask |
| doubleSided | `side: DoubleSide` | Render Face: Both | Two Sided |

### Three.js

```js
const mat = new THREE.MeshStandardMaterial({
  map: baseColorTex,
  normalMap: normalTex,
  roughnessMap: ormTex,
  metalnessMap: ormTex,
  aoMap: ormTex,          // needs a second UV set (uv2/uv1 depending on version)
  vertexColors: true,
  roughness: 1.0,
  metalness: 1.0,
  envMapIntensity: 1.0,
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
scene.environment = pmrem.fromEquirectangular(hdr).texture;
```

- Use `GLTFLoader`; `COLOR_0` becomes vertex colors; custom `_AO` is available via `geometry.getAttribute('_AO')` if the shader needs raw AO.
- Add `EffectComposer` with `RenderPass`, `SSAOPass`/`GTAOPass`, `UnrealBloomPass`, `OutputPass`; enable shadows; use `PMREMGenerator` for HDRI.

### Unity URP

- Lit/Shader Graph: Base Map × Vertex Color; Normal Map; Metallic/Smoothness from ORM; Ambient Occlusion; Emission; Alpha/Alpha Clip; Render Face Both for foliage.
- Use `Universal Render Pipeline/Unlit` only for pure emissive/UI; otherwise Lit.
- Add Reflection Probe, Post-processing Volume (Bloom, SSAO, Tonemapping ACES, Color Adjustments), shadow settings; check `MeshRenderer` material slots and lightmap UVs.

### Unreal

- Material Instance: Base Color texture × Vertex Color; Normal; Roughness/Metallic from ORM; Ambient Occlusion; Emissive; Two Sided for foliage; Blend Mode/Alpha for glass.
- Use Lumen/Reflection Captures, Post Process Volume (Bloom, AO, Tone Curve), and check Nanite/Lumen compatibility if enabled.
- Import glTF via Interchange; verify vertex colors, material slots, and texture color spaces.

## Engine integration: collision, LOD, streaming

### Collision

- Use simple primitives/convex hulls, not the render mesh; separate collision layer/collection; name `COL_<Asset>_<Part>`.
- Match scale/origin; test player capsule, stairs, doors, windows, roof slopes; add trigger volumes for interaction; set physics materials (friction/bounce).
- Keep collision meshes low-poly; avoid non-manifold/concave hulls; test in target engine.

### LOD

- Near LOD0, far LOD1/LOD2; thresholds by screen size/percentage; hysteresis; optional cross-fade/dither.
- Preserve silhouette, material read, and skeleton/bone names; test popping at thresholds; LOD bias; import settings.
- Unity: `LODGroup`; Unreal: LOD settings/HLOD; Three.js: `THREE.LOD` with distance thresholds.
- Keep LODs in separate collections/files; hide non-active LODs in `.blend`; export separate GLBs or a multi-LOD file if the engine supports it.

### Streaming / performance

- Asset bundles/Addressables; async loading; texture streaming/mipmaps; occlusion culling; instancing; lightmaps/reflection probes; memory budgets.
- Compress: Draco for geometry, KTX2/WebP for textures; keep fallback; check platform support.
- Budgets: triangles, draw calls, material count, texture memory, overdraw, LOD count; profile in target engine.

### Scene conventions

- Units meters; glTF Y-up, Blender Z-up; origin at base center; scale 1; no negative scale; consistent naming; layers/tags; lightmap UVs; reflection probes; navmesh; audio.

## File organization and naming

Use one folder per asset/project. Keep source, exports, renders, tools, and docs separate; keep scratch files outside the project.

### Project hierarchy (supports multiple `.blend` files)

```text
<Project>/
  README.md                      # specs, Blender file index, rebuild commands, QA
  ArtSource/
    <Asset>.blend                # canonical master (LOD0 visible, LOD1 hidden)
    <Asset>_<Variant>.blend      # approved variant master
    <Asset>_<Stage>.blend        # optional stage master: _whitebox, _blockout, _lookdev
    Studies/
      <Study>.blend              # WIP/experiments; never shipped
      archive/
        <OldAsset>.blend         # archived master when user approves replacement
    References/
      <Ref>.blend                # licensed reference/kitbash; read-only
    Textures/
      manifest.json
      <key>_detail.jpg
      <key>_normal.jpg
      <key>_rough.jpg
      <key>_mr.jpg
      lod1/
        <key>_detail.jpg
        ...
    <Asset>.glb
    <Asset>_LOD1.glb
    <Asset>_<Variant>.glb
    <Asset>_<Variant>_LOD1.glb
  Renders/
    <Asset>_front.png
    <Asset>_34.png
    <Asset>_close.png
    <Asset>_closewin.png
    <Asset>_far_lod.png
    <Asset>_whitebox.png
    <Asset>_<Variant>_front.png
    ...
  Tools/
    build_<asset>.py
    <asset>_lib.py
    export_glb.py
    render_<asset>.py
    prepare_textures.py
    whitebox.py
  Docs/                          # optional
    QA.md
    CHANGELOG.md
  AssetLibrary/                  # optional cross-task library (validated assets only)
    manifest.json                # single source of truth: name/blend_path/object_names/dims_m/license/status
    <asset>.blend
```

For a multi-asset project, use one subfolder per asset under `ArtSource/` (`ArtSource/<AssetA>/<AssetA>.blend`, `ArtSource/<AssetB>/<AssetB>.blend`) and a shared `ArtSource/Shared/Textures/`; small single-asset projects can stay flat as above. Never put two unrelated masters in one `.blend`.

### Multiple `.blend` rules

- One `.blend` = one canonical master for one asset/variant/stage. Master `<Asset>.blend`; variant `<Asset>_<Variant>.blend`; stage `<Asset>_<Stage>.blend`; study `Studies/<Study>.blend`; reference `References/<Ref>.blend`.
- `ArtSource/` root holds approved masters and exports; `Studies/` holds WIP/experiments; `References/` holds licensed reference/kitbash files (read-only). Do not ship `Studies/` or `References/` in the export package.
- Keep a **Blender file index** in `README.md`:

| File | Role | Status | LODs | Textures | Last verified |
| --- | --- | --- | --- | --- | --- |
| `ArtSource/森林木屋.blend` | master | approved | LOD0 visible, LOD1 hidden | packed (21) | 2026-12-28 |
| `ArtSource/<Asset>_<Variant>.blend` | variant | approved/archived | ... | ... | ... |
| `ArtSource/Studies/whitebox.blend` | study | WIP | blockout | none | ... |

- Variants: keep the original master unless the user explicitly approves replacing it; if replacing, archive the old master under `Studies/archive/` or an external backup. Never use `final`, `final2`, `new`, `copy`, `v2`, `test`, `temp` in filenames.
- Each master: pack textures (`bpy.ops.file.pack_all()`), hide non-active LODs in viewport/render, keep modifiers live where practical, no `.blend1` backups in the project, no external absolute texture paths.
- Export from a copy; do not apply destructive modifiers to the master. Keep generator scripts/seeds/texture manifest with the asset.
- If a `.blend` is a study, put the question it answers in its name (`roof_tile_study.blend`, `clay_face_study.blend`), not a date or `test`.

### Cross-task asset library and scene package

- When several validated assets should be reused across scenes, keep `AssetLibrary/manifest.json` + one `<asset>.blend` per asset. Only validated/finished assets enter; use semantic lowercase snake_case names (`truck`, `stop_sign`); the manifest is the single source of truth (`name`, `blend_path`, `object_names`, `dims_m`, `created_at`, `license`, `status`). Save selected objects + materials/mesh data as their own `.blend`, not by saving the whole scene.
- Append with `bpy.data.libraries.load(path, link=False)`: snapshot `before = set(bpy.data.objects.keys())`, assign `data_to.objects` inside the `with` block, then diff object names after and assert the imported list is non-empty. `bpy.data.libraries.load` lists are only guaranteed inside the `with` block. For a whole scene, `bpy.ops.wm.append` needs `directory` pointing to `<file.blend>/Object`. Reuse one master and instance repeats; do not append the same asset once per placement.
- For multi-round projects, split the generator into a scene package: `build.py` / `config.py` / `materials.py` / `geometry.py` / `layout.py` / `assertions.py` / `components.json` / `inspect.py`; one-way dependencies; no magic numbers; patch one file per change. Details, naming prefixes (`Mst_`, `Inst_`, `Lgt_`, `Env_`, `Mat_`) and modification location table: `references/scene-package-and-asset-library.md`.

### Skill folder hierarchy (this skill)

```text
3d-art-quality/
  SKILL.md                         # self-contained core; always load
  assets/
    core-loop.png                  # core-orchestration diagram (README): modeling loop → render prompt
    core-loop.html                 # diagram source (Claude-style HTML)
  scripts/
    fetch-references.mjs           # first run: downloads the 5 reference projects into references/<name>/ at pinned commits
  references/
    blender-assembly-checklist.md  # connection map, bounds/overlap, finalize/audit
    blender-5x-api-and-qa.md       # Blender 5.x API, QA profiles, re-import verification, budgets
    lighting-and-lookdev.md        # exposure, material verification, camera, NPR
    scene-package-and-asset-library.md # scene package, naming, modification table, multi-.blend library
    lod-export-matrix.md           # LOD budgets, export verification matrix, delivery template
    character-reference-workflow.md # reference sheets, matched views, base mesh + repaint, rig evidence
    structure-and-clipping-playbook.md # minimal-unit decomposition, dimension-driven joins, clipping/overlap policy, file hygiene, evidence pack
    cloth-and-garment-simulation.md    # direct-mesh vs human modeling craft (cloth simulation, sculpting, hand refinement), Blender cloth recipe, failure table, numeric checks, freeze/refine
    edinburgh-distilled.md         # distilled patterns from the Edinburgh reference project (pipeline, masonry, runoff, wet road, verify)
    edinburgh-through-the-lens/    # INDEX.md + fetched project (node scripts/fetch-references.mjs edinburgh): MIT code / CC BY 4.0 assets, survey/, sound/, tools/assets.py for the Poly Haven materials
    treegen-distilled.md           # distilled patterns from the TreeGen Studio vegetation kit
    treegen-studio/                # INDEX.md + fetched project (… treegen): TreeGen v2.33.0 source repo + TreeGen-Engines kit (dist/TreeGen.html, CLI, Blender add-on, plugins, recipes)
    humanoit-distilled.md          # distilled character craft from Humanoit (likeness, hair, face, garments, engine export, HDRI)
    humanoit/                      # INDEX.md + fetched project (… humanoit): complete Humanoit 1.7.0 repo (src/, public/, docs/, 12 skills/, mcp/, tests/, scripts/, …)
    anime-pilot/                   # INDEX.md + fetched project (… anime-pilot): anime-character-in-code skill + Clay Engine project (clay.json, models/, src/, assets/, prompt/)
    anime-character-studio/        # INDEX.md + fetched project (… anime-character-studio): Blender anime/stylized character skill (SKILL.md, references/ + locale/, scripts/studio.py, portrait.py, review.py)
    sources-and-licenses.md        # GitHub repos, licenses, what was distilled
  examples/
    blend/
      README.md                    # how to add multiple .blend studies
      whitebox-template.blend      # generic blockout + scale reference + collections
      assembly-study.blend         # small table assembly with clean transforms
```

The repository ships rules, scripts and templates only. Each `references/<name>/` folder holds just its `INDEX.md` until `node scripts/fetch-references.mjs` downloads the project into it; after that the folder holds the fetched project next to the INDEX.

`SKILL.md` stays self-contained so the core rules always load; `references/` and `examples/blend/` are optional deep dives. Add one `.blend` per study under `examples/blend/` with a descriptive name; never overwrite an existing study.

### Naming rules

- Technical filenames: ASCII `snake_case` or `kebab-case`; no spaces. Localized display names are fine for the asset/variant (e.g. `森林木屋_圣诞`), but scripts/textures stay ASCII.
- LODs: near LOD0 has no suffix; far `_LOD1`, `_LOD2`; collections `LOD0_近景`, `LOD1_远景`; far objects prefixed `LOD1_`; GLB `<Asset>_LOD1.glb`.
- Blender: collections by LOD and category (`Structure`, `Roof`, `Porch`, `Openings`, `Props`, `Nature`, `Christmas`); objects `Category_Name` or `Xmas_Santa`; no `.001` duplicates; materials `Wood`, `Stone`, `Clay`… matching texture keys; no `Material.001`.
- Textures: `<key>_detail.jpg`, `<key>_normal.jpg`, `<key>_rough.jpg`, `<key>_mr.jpg`; LOD1 copies in `lod1/` with the same names; `manifest.json` records source, license, outputs.
- Renders: `<Asset>_<view>.png` or `<Variant>_<view>.png`; views `front`, `34`, `close`, `closewin`, `far_lod`, `whitebox`; keep resolution/samples in README.
- Scripts: `build_<asset>.py`, `<asset>_lib.py`, `export_glb.py`, `render_<asset>.py`, `prepare_textures.py`, `whitebox.py`; deterministic seeds; no temp scripts in the project.
- GLB: node/mesh `<Asset>_LOD0` / `<Asset>_LOD1`; materials named by category; embedded textures; no cameras/lights; Y-up.
- Docs: root `README.md` with specs, texture sources/license, rebuild commands, QA notes, Blender file index; optional `Docs/QA.md` and `Docs/CHANGELOG.md`.

### `.blend` templates vs `.py` generators

- A `.blend` template is an editable scene/asset master: geometry, materials, modifiers, collections, pivots, LOD visibility, render settings. Use it when you want to fork a finished look or append existing parts.
- A `.py` generator is a procedure: parameters, seeds, helper libraries, rebuild/batch. Use it when you need reproducibility, parameter sweeps, or clean diffs.
- Windpost's `ArtSource/*.blend` are generated masters from `Tools/` Python scripts, not clean starter templates: they may have many objects/materials, no collections, project-specific `WP_*` pivots/`Tint` vertex colors, and no packed textures. Treat them as reference/source assets; copy to your project, rename, clean up, and check the repo license before redistribution. For a reusable starter, use a cleaned `.blend` template (like `examples/blend/`) or adapt the generator.

## Open-source Blender skills and sources

Downloaded and studied on 2026-12-28 (local study copies, not part of the project):

| Repository | License | What to reuse |
| --- | --- | --- |
| [arjun988/blender-skills](https://github.com/arjun988/blender-skills) | MIT | 95-skill pack; `blender-modeler` (modifier stack, collections, cleanup), `procedural-modeling` (seed/variation/realize), `lod-pipeline` (budgets/validation), `asset-optimization` (audit), `export-pipeline` (verification matrix), `environment-artist` (modular kits/composition), `character-artist` (proportions/edge loops), `creature-artist` (anatomy/muscle flow), `cozy-wholesome-mood`. |
| [EL4CTEO/blender-skills](https://github.com/EL4CTEO/blender-skills) | MIT | 28 Blender 5.2 LTS/5.3 skills + 45 headless tools; `blender-core` (runner/exit codes, data APIs, API migration), `blender-scene-setup`, `blender-hardsurface-modeling`, `blender-retopology-uv`, `blender-pbr-materials`, `blender-asset-qa`, `blender-game-optimization`, `blender-export-pipelines`, `blender-character-rigging`, `blender-lighting-lookdev`, `blender-stylized-npr`, `blender-environment-kits`. |
| [capybala18/capybala-bpy-skill](https://github.com/capybala18/capybala-bpy-skill) | MIT | Headless bpy skill (Blender 5.1.2 verified); path resolution, scene package split, modification location table, naming prefixes, component table/semantic assembly checks, cross-task `AssetLibrary/manifest.json` + multiple `.blend` files, exposure/luma calibration, text/wear/decal planning. |
| [ProfRino/Blender-MCP-Assembly-Skill](https://github.com/ProfRino/Blender-MCP-Assembly-Skill) | No license file found — ideas only, do not copy text/code | Connection map before code; `size=2` cubes; bmesh directional beams; `transform_apply` inside loops; derive spans from verified bounds; subsurf overshoot; `verify_bounds`/`verify_overlap`; `finalize`/`audit_all`. |
| [grapeot/gpt_3d_skill](https://github.com/grapeot/gpt_3d_skill) | No license file found — ideas only, do not copy text/code | Deterministic headless runs + log inspection; `bpy.ops.file.pack_all()`; structured collections; watertight curved terminations; multi-angle cameras from bounds; pitfalls (inverted solidify, canopy occlusion, wrapper exit 0); reference-sheet character workflow; rigging evidence tiers; source-model preservation; shareable HTML handoff. |
| [w1379/Edinburgh-Through-the-Lens](https://github.com/w1379/Edinburgh-Through-the-Lens) | MIT code / CC BY 4.0 models, renders, film (`1bc5166`, 2026-12-15) | Fetched as reference source into `references/edinburgh-through-the-lens/` by `node scripts/fetch-references.mjs edinburgh` (not redistributed by this repo); distilled in `references/edinburgh-distilled.md`: prepare-cache → Blender-assemble → reopen-verify pipeline; wall-local `(u,d,z)` authoring; stable-hash seeds; coursed masonry with `Quarry`/`Patina` face attributes; geometry-driven runoff atlas; wet-road coat/roughness/normal recipe and millimetre puddle meshes; shift-lens camera helper; Is-Camera-Ray sky split; 90-round trial-shot log; reopen assertion receipts. |

Further reading (not cloned/read here): `ifBars/blender-agent-studio`, `sandraschi/blender-mcp`, `agmmnn/awesome-blender`, `threedle/ll3m`, `wojtryb/Procedural-Building-Generator`, `alexderbin/sketch3d-blender-architecture`, `vvoovv/bcga`, `zorrobyte/asset-studio`, `shotah/penguin_pass`. Full URLs, commits and license notes: `references/sources-and-licenses.md`.

License rule: keep the source URL and license in `references/sources-and-licenses.md`; do not paste unlicensed repository text into this skill. Distilled rules are rewritten in our own words.

**Credits and inspiration** (full author/source/inspiration table in `references/sources-and-licenses.md`): Edinburgh Through-the-Lens (w1379) for the street-scale realism stack and verification; TreeGen Studio (SamG-Coder) for the vegetation kit; Humanoit (Avetis Zakharyan / azakhary) for character-editor craft, likeness discipline and engine-export notes; anime-pilot (Andrew DiZenzo) for anime-in-code and toon shading; anime-character-studio (TY / ycwdjb599-hub) for the Blender anime-character workflow; arjun988, EL4CTEO, capybala18, ProfRino, grapeot for earlier Blender skill rules; and the local Windpost project for the original pipeline and character scripts. Fetched files keep their upstream licenses.

## Read the Windpost project when you need concrete code

Path: the local Windpost project (for the Edinburgh reference project, fetch and use `references/edinburgh-through-the-lens/` — see "Reference project" above and `references/edinburgh-distilled.md`; for trees and foliage, the fetched TreeGen Studio project in `references/treegen-studio/` with `references/treegen-distilled.md` is the first stop).

Read only the files needed for the current task; the project is ~268 MB and ~20k lines of generator scripts. Do not load the whole project.

### Architecture / buildings

- Mesh helpers, blocks, bevels, placement: `Tools/Architecture/geo.py`
- Building generators: `Tools/Architecture/houses.py`, `roof.py`, `joinery.py`, `details.py`, `palette.py`, `build.py`, `verify.py`
- Special structures: `Tools/Architecture/windmill.py`, `belfry.py`, `beacon.py`, `annex.py`, `court.py`, `wheel.py`, `window_scene.py`, `studio.py`
- Art direction and budgets: `docs/architecture.md`, `refs/docs/architecture.md`

### Vegetation / botany

- Tree generator kit (fetched on first run, MIT): `references/treegen-studio/` — CLI `dist/blender/generator.cjs`, Blender add-on `plugins/blender/treegen.py`, bridge `scripts/bridge.js`, species `dist/blender/species.json`, recipes `docs/files/trees/*.json`; usage and gotchas in `references/treegen-distilled.md`.
- Generators: `Tools/Botany/fir.py`, `flora_mesh.py`, `orchard.py`, `outcrop.py`, `riparian.py`, `wetland.py`, `wildflowers.py`, `nest.py`
- Build/check/preview: `Tools/Botany/build.py`, `check.py`, `preview.py`
- Docs: `docs/botany.md`, `refs/docs/botany.md`

### Characters / creatures

- Character pipeline: `Tools/Characters/atelier.py`, `tailoring.py`, `headwear.py`, `insignia.py`, `satchel.py`, `trades.py`, `board.py`, `portrait.py`, `studio.py`, `distant.py`, `tabby.py`, `wildlife.py`
- Build/verify: `Tools/Characters/build.sh`, `verify.py`
- Docs: `docs/characters.md`, `refs/docs/characters.md`, `docs/trades.md`, `refs/docs/trades.md`

### Baking / export / QA

- Bake pipeline (vertex AO, palette, LOD, packing): `Tools/bake.py`, `Tools/bake.sh`
- Verification/compare/receipts: `Tools/verify.sh`, `Tools/compare.py`, `Tools/receipts.py`, `Tools/encode.py`, `Tools/encode-run.py`, `Tools/studies.py`
- QA docs: `docs/qa-world.md`, `docs/qa/physics.txt`, `refs/docs/materials.md`

### Shaders / rendering

- URP shaders: `Assets/Resources/Shaders/Enamel.shader`, `Meadow.shader`, `Lake.shader`, `LakeLight.hlsl`, `AlpineSky.shader`, `Drift.shader`, `Contact.shader`, `Guide.shader`
- Design/art direction: `docs/design/unity-edition.md`, `docs/design/studio.md`, `docs/design/nightmail-art.md`, `refs/docs/target.md`

### Rigging / animation

- Rigging/mechanical reference: `Tools/Deepwork/rigging.py`, `build.py`, `verify.py`, `workings.py`, `gallery.py`, `README.md`
- Character build scripts: `Tools/Characters/build.sh`
- Note: inspect the target rig before reusing; these are project-specific examples, not a generic rig library.

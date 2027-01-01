# Distilled from TreeGen Studio (SamG-Coder/ProcThreeTree)

Reference project: `references/treegen-studio/` — fetched on first run with
`node scripts/fetch-references.mjs treegen`: the upstream source repo at `00129e3` plus the official
**TreeGen-Engines v2.33.0** kit (`TreeGen-Engines.zip`, SHA-256
`2bad0167f074a397db3775f1aba2d5cf7416337d42f5ca532610b5a7ff4af13c`): offline Studio (`dist/TreeGen.html`),
Blender add-on + CLI generator, bridge server, engine plugins, docs, tutorial recipes. MIT license
(`LICENSE`); the English tree-prompt model derives from BERT-Tiny (Apache-2.0, `tree-prompt/NOTICE.md` +
`LICENSE-2.0.txt`).
Upstream: https://github.com/SamG-Coder/ProcThreeTree, release v2.33.0 (`00129e3`, 2026-12-29).
Verified 2026-12-30 with Blender 5.2.2 LTS, Node 24.14, Windows 11.

## 1. What it is and when to reach for it

- A procedural tree generator: a JSON **recipe** (species, height, branch/shape, bark, leaves, LOD,
  wind, collision) grows a complete tree with bark + leaf meshes, packed textures, mesh levels, vertex
  tint, wind weights and collision capsules. It ships a **2058-name species list**
  (`dist/blender/species.json`, includes `Japanese Maple`, `Japanese Red Maple`, `Japanese Cedar`,
  `Japanese Cherry`, …), 10 hand-tuned tutorial recipes, 2 Oak sample recipes and a plant library.
- Reach for it whenever a scene needs believable trees/foliage of a real species — hero or background —
  instead of hand-rolling leaf-card generators from primitives. Keep procedural card generators (see the
  Kiyomizu-dera and Windpost notes) for art-directed one-off silhouettes, tiny budgets, or when the
  pipeline must stay 100% script-generated with no external kit.
- Also inside Studio: Draw branches (picture matching), materials/leaf shapes, LOD + impostors, skeletal
  wind, 2D sprites, grass/terrain planting, scene designer.

## 2. Kit map (`references/treegen-studio/`)

| Path | Role |
| --- | --- |
| `dist/TreeGen.html` | Offline Studio, one 52 MB self-contained WebGL2 web app (open by double-click for standalone use) |
| `dist/blender/generator.cjs` | 15 MB Node generator: `node generator.cjs out.ptt [recipe.json \| old.ptt]` → PTT1 |
| `dist/blender/species.json` | 2058 species names accepted by recipes (`"species": "Japanese Maple"`) |
| `plugins/blender/treegen.py` | Blender add-on (4.3+, tested 5.2.1/5.2.2): File → Import → TreeGen, 3D View sidebar `TreeGen`, bridge start/stop, preferences |
| `scripts/bridge.js` | Loopback server on `127.0.0.1:47831` (Node 20+, no npm deps) serving Studio per editor channel |
| `plugins/{unity,unreal,godot,giants,spawn}` | Engine plugins (`.treegen` native import, wind, LODs, collision); not needed for Blender |
| `docs/` | Offline tutorials, guides (`draw-branches`, `shape`, `levels`, `foliage`, `impostors`…), engine pages, tree tutorials, troubleshooting |
| `docs/files/trees/*.json` | 10 editable tutorial recipes: english-oak, river-red-gum, greek-olive, snow-gum, italian-stone-pine, giant-sequoia, bristlecone-pine, scots-pine, weeping-willow, silver-birch |
| `docs/files/*.json` | `drawn-english-oak.json`, `woodland-oak.json`, `ecuador-epiphytes.json` |
| `tree-prompt/` | English description → recipe model (BERT-Tiny derivative, local inference) |

## 3. Verified no-browser pipeline (fastest for agents)

```sh
cd references/treegen-studio
# 1. recipe JSON -> PTT1 (1.25 s, 6.2 MB for silver-birch)
node dist/blender/generator.cjs out.ptt docs/files/trees/silver-birch.json
# 2. PTT1 -> .blend headless (4.8 s) — imports via the add-on module, no GUI
blender -b --factory-startup --python-exit-code 1 --python plugins/blender/treegen.py -- out.ptt out.blend
```

- The resulting `.blend` holds two editable meshes with packed maps: `bark_LOD0` (60,802 polys for
  silver-birch) and `leaf_LOD0` (40,964 polys), materials `bark` and `leaf`.
- Recipes are plain JSON (`kind`, `version`, `seed`, `detail`, `height`, `radius`, `lean`, `habit`,
  `branches`, `spread`, `density`, `leafSize`, `shape`, `leaf`, `bark`, `barkType`, `weathering`, …).
  Copy a recipe, change `species` (must be in `species.json`) and parameters, regenerate. PTT1 is one
  mesh level and has no cut-wood part — for multi-LOD / collision / wind / cut wood export `.treegen`
  from Studio (or use the GLB/FBX/OBJ exports).
- `node dist/blender/generator.cjs new.ptt old.ptt` rebuilds from the header of an older pack.

## 4. Blender add-on and live bridge (verified)

- **Install**: Preferences → Add-ons → Install from Disk → `plugins/blender/treegen.py`; enable
  *TreeGen Studio*. Headless: `bpy.ops.preferences.addon_install(filepath=…, overwrite=True)` then
  `bpy.ops.preferences.addon_enable(module='treegen')`, `bpy.ops.wm.save_userpref()`.
  Registered operators: `import_scene.treegen` (File → Import → TreeGen), `mesh.treegen_fetch`
  (Import current tree), `wm.treegen_bridge_start/stop`, panel `TREEGEN_PT_bridge` in the 3D View sidebar.
- **Add-on preferences**: `Engine kit folder` = the folder that contains `scripts/` and `dist/`
  (e.g. the extracted kit); switch on *Start the Studio bridge with Blender* (off by default; the
  add-on runs `node scripts/bridge.js --attached` so the bridge dies with Blender; an already running
  bridge is reused, never stopped). *Node.js program* only if Node 20+ is not found automatically.
- **Studio URL is exactly `http://127.0.0.1:47831/blender`.** The bridge only matches
  `/unity|/unreal|/godot|/blender` (optionally `/call|/poll|/result`); `/` or `/blender/` returns
  HTTP 403, which Chromium shows as “127.0.0.1 拒绝访问 / 你没有查看此页面的权限”. The Host header must be
  `127.0.0.1:47831` (not `localhost`). One Studio tab per editor channel; a `file://` Studio tab or
  the public site cannot talk to the bridge (Origin check) — `file://` still works standalone.
- **Loop**: open the bridge URL in a WebGL2 browser → pick/edit the tree → Blender `N → TreeGen →
  Import current tree` (or the same button in the sidebar). From Python:
  `import treegen; treegen.call_studio("treegen_edit", height=9.3); treegen.grow(treegen.call_studio("treegen_pack"))`.
- **Local API**: `POST http://127.0.0.1:47831/blender/call` with headers `X-TreeGen: 1` and JSON
  `{"name":"treegen_state","args":{}}`; tools `treegen_list`, `treegen_state`, `treegen_edit`,
  `treegen_lod`, `treegen_wind`, `treegen_pack`, `treegen_nanite`, `treegen_export`, `treegen_draw`,
  `treegen_card`, `treegen_reference`… A call waits up to 60 s for an open matching Studio tab
  (504 “Open the matching Studio tab and try again” otherwise). The bridge is loopback-only with no
  auth — run it only on a trusted machine.

## 5. Export formats (pick by consumer)

| Export | Use for | Notes |
| --- | --- | --- |
| Engine plugins (`.treegen`) | Unity / Unreal / Godot native assets **and editable Blender import** | 1–6 mesh levels, colour/normal/ORM maps, vertex tint, wind params, optional collision capsules; Blender add-on reads it |
| Unreal Nanite (`-nanite.treegen`) | Unreal Nanite source | full-resolution mesh + fallback |
| BlenderCLI (PTT1) | Headless Blender / SmartImposter workflows | one zlib mesh level, no cut-wood part |
| GLB / embedded glTF | Portable textured mesh | static, no wind |
| FBX | Engine interchange | static, metre scale; normal map is DirectX; verify alpha |
| OBJ ZIP “Model + materials” | Generic DCC | keep MTL + textures + leaf mask beside the OBJ; alpha cutoff ~0.43, two-sided |
| Wavefront OBJ | Geometry only | vertex colours only, no cutout → leaves render as rectangles |
| USDZ / PLY / STL / Leaf transforms JSON / Shader graph ZIP | USD, point clouds, 3D print, custom leaf systems, graph styles | see `README.md` |

Blender import keeps normals, UVs, linear vertex tint, packed textures and the recipe; lower levels start
hidden; Blender receives a **static** scene (wind weights stored in the `Tree wind` point attribute).

## 6. Matching a tree to a reference picture (v2.33)

- Studio → **Draw branches** (press `B`), six tabs: *Picture* (put the reference's wood behind the
  model and its leaves in front), *Heat map* (match % for outline, wood, leaves), *Match colours*
  (bark, leaves, new growth sampled from the picture), *Crown shape: Picture* (grow branches in the
  outline, open gaps between clumps), *Hang* (willow/birch strands), *Start new branches on: Trunk*.
- Agent/WebMCP tools: `treegen_reference` (splits the picture, takes colours, measures the match),
  `treegen_draw` (steps incl. `place`, `card`), `treegen_card` (flat branch card), `treegen_sketch`.
- Tutorials under `docs/trees/` show ten finished species with settings and editable recipes.

## 7. Gotchas

- Blender gets static meshes — no live wind; use Unity/Unreal/Godot plugins for wind.
- PTT1 (CLI) is a single simplified level; full LODs/collision/cut wood need Studio `.treegen`.
- Species names are validated against `species.json`; keep a recipe's `species` in that list.
- Studio needs WebGL2; the offline HTML is 52 MB, first load takes a few seconds.
- The kit is versioned v2.33.0 (docs mention a v2.33.1 release); keep the copied kit as the pinned
  reference and update the copy when upgrading.
- Blender 4.3+ required; bridge needs Node 20+.

## 8. Mapping to this skill

- **Vegetation checklist**: for real-species trees (oaks, pines, birches, maples, cedars…), start from
  TreeGen — pick a tutorial recipe or species, generate via the no-browser CLI→PTT1→`.blend` path for
  batch runs, or open Studio through the bridge for interactive art direction. Fall back to procedural
  card generators only for bespoke silhouettes/budgets.
- **Reference-driven art**: TreeGen's *Picture / Match colours / Heat map* workflow is the tool-side
  version of this skill's "Image and reference input workflow".
- **Export/LOD**: `.treegen` from Studio already carries LOD levels, tint, ORM maps and capsules — check
  them in the target engine as the Export verification matrix requires.
- **Licensing**: keep `LICENSE`, `tree-prompt/NOTICE.md` and `LICENSE-2.0.txt` with the copied kit.

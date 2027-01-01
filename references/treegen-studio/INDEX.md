# TreeGen Studio — fetched reference project (v2.33.0)

Upstream: [github.com/SamG-Coder/ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree) — **TreeGen Studio
v2.33.0**, commit `00129e3` (2026-12-29). License: **MIT** (`LICENSE`); `tree-prompt/` derives from Google
BERT-Tiny (Apache-2.0, `tree-prompt/LICENSE-2.0.txt`, `NOTICE.md`). Distilled rules live in
`../treegen-distilled.md`.

This folder is **populated on first run** — the skill repository keeps only this INDEX note and the link:

```sh
node scripts/fetch-references.mjs treegen      # from the skill root
```

The fetch downloads two pinned things into this folder:

1. the **full upstream source repository** at commit `00129e3` (3,644 files: `src/`, `editor/`, `plugins/`, `docs/` Markdown + images, `examples/`, `test/`, `scripts/`, `tree-prompt/`, root `index.html` — the built Studio page);
2. the official **TreeGen-Engines kit** release asset `TreeGen-Engines.zip` (SHA-256 `2bad0167f074a397db3775f1aba2d5cf7416337d42f5ca532610b5a7ff4af13c`), which adds `dist/TreeGen.html` (single-file offline Studio), `dist/blender/` (CLI generator `generator.cjs` + `species.json`), the offline HTML docs and `scripts/bridge.js`.

`--force` re-downloads. Both together are the complete project: source plus the runnable kit.

## What you get

| Path | What |
| --- | --- |
| `dist/TreeGen.html` | The offline Studio: a single-file WebGL2 app (≈50 MB), open it in a browser — no server needed |
| `dist/blender/` | CLI generator `generator.cjs`, `species.json` (2058 species), `NOTICE.txt` |
| `index.html` | The built Studio page from the source repo (same app as `dist/TreeGen.html`) |
| `src/` | Generator source (JS modules: growth, bark, branches, leaves, forest, plants, rocks, …) |
| `editor/` | Studio editor source (app, panels, locales, images) |
| `plugins/blender/treegen.py` | Blender add-on (Blender 4.3+, verified on 5.2.2) |
| `plugins/unity/`, `plugins/unreal/`, `plugins/godot/`, `plugins/giants/`, `plugins/spawn/` | Engine plugins (wind, LODs, importers) |
| `scripts/bridge.js` | Loopback bridge for live Studio ↔ editor sessions (`node scripts/bridge.js`, Node 20+) |
| `docs/` | Guides and engine docs (Markdown + images from the repo, offline HTML from the kit) + `docs/files/trees/*.json` (10 editable tutorial recipes) |
| `tree-prompt/`, `examples/`, `test/` | Prompt model assets (BERT-Tiny, Apache-2.0), example projects, test suite |
| `README.md`, `LICENSE`, `package.json` | Upstream readme, MIT notice, scripts |

TreeGen turns a recipe into a procedural tree — bark, leaf cards, LODs, wind weights, colour/ORM maps — and
exports meshes (OBJ, GLB/glTF, FBX, USDZ, PLY, STL), engine packages and Blender CLI data. It covers trees,
shrubs, conifers, palms, grasses/meadows, flowers, ivy and rocks.

## How to use it

1. Open `dist/TreeGen.html` in Chrome/Edge, load a recipe or one of `docs/files/trees/*.json`, adjust and export.
2. Headless Blender: install `plugins/blender/treegen.py`, generate with `dist/blender/generator.cjs` + `species.json`.
3. Engine import: export `.treegen` from Studio and use the matching plugin under `plugins/`.
4. Read `../treegen-distilled.md` first for the transferable patterns (recipe structure, LOD/wind budgets, leaf cards, impostors).

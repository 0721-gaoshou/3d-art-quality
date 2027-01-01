# Sources and Licenses

Last reviewed: 2027-01-01 (reference projects are fetched on first run by `scripts/fetch-references.mjs` into `references/<name>/` at pinned commits; author/source/inspiration table; link fixes).

## Reference projects (fetched on first run into `references/<name>/`)

| Repository | License | Commit | Where / what |
| --- | --- | --- | --- |
| [w1379/Edinburgh-Through-the-Lens](https://github.com/w1379/Edinburgh-Through-the-Lens) | Code/docs MIT; original 3D models, renders, film, arrangement CC BY 4.0; third-party data (OSM ODbL, Scottish LiDAR OGL v3.0, fonts, Poly Haven CC0, sounds) per `THIRD_PARTY.md` | `1bc5166` (2026-12-15) | Fetched into `references/edinburgh-through-the-lens/` by `node scripts/fetch-references.mjs edinburgh` (upstream repo at `1bc5166`: 311 files — 242 `src/*.py`, `tools/`, `docs/*.md` + `gallery/`, `manifests/`, `survey/` 34 MB, `sound/` 14 MB, `LICENSES/`, `README.md`, `README.en.md`, `AGENTS.md`, `THIRD_PARTY.md`). Poly Haven materials (≈300 MB, 68 files) are downloaded by upstream `python tools/assets.py` with SHA-256 checks. The skill repo keeps only `references/edinburgh-through-the-lens/INDEX.md`. Distilled rules: `references/edinburgh-distilled.md`. |
| [azakhary/humanoit](https://github.com/azakhary/humanoit) — Humanoit 1.7.0 | MIT for original code and documentation; **excludes** models, data, artwork, media and third-party material (see `LICENSES.md`: MetaHuman/Epic terms, SAFE-Hair noncommercial research, AnyHair/GroomLab Apache-2.0, pending-review textile packages) | `9590657` (2026-12-30, release 1.7.0) | Fetched into `references/humanoit/` by `node scripts/fetch-references.mjs humanoit` (full upstream repo at `9590657`: `src/`, `public/` web assets, `tests/`, `scripts/`, `services/`, `companion/`, `deploy/`, `examples/`, `community/`, `docs/` + images, `skills/humanoit-*/`, `mcp/`, root project files). The skill repo keeps only `INDEX.md`; the fetched `public/` binaries/artwork and the ~83 MB of publisher-terms character data installed by `npm run setup:local` stay local and are not redistributed. Distilled rules: `references/humanoit-distilled.md`. |
| [andrewtdiz/anime-pilot](https://github.com/andrewtdiz/anime-pilot) — `anime-character-in-code` skill | MIT (`LICENSE`), **except** the reference drawings in `prompt/` (fetched from upstream for local use only, not redistributed) | `acd77b1dc71295ae664a1c0c40779b85bf34cda2` (branch `mainline`, 2026-12-26) | Fetched into `references/anime-pilot/` by `node scripts/fetch-references.mjs anime-pilot` (full upstream repo at `acd77b1`: skill files `SKILL.md`, `references/`, `scripts/compare.py` copied from `.claude/skills/anime-character-in-code/` to the folder root; Clay Engine project `clay.json`, `models/`, `src/`, `main.ts`, `tools/`, `tests/`, `assets/textures/`; `docs/` stills; `prompt/` reference drawings). The skill repo keeps only `INDEX.md`. |
| [ycwdjb599-hub/anime-character-studio](https://github.com/ycwdjb599-hub/anime-character-studio) — `anime-character-studio` skill | MIT for the skill files only (`SKILL.md`, `agents/openai.yaml`, `references/`, `scripts/`, `assets/copper.json`, `assets/indigo.json`) per `LICENSE-SCOPE.md`; **excludes** A-Jian artwork, renders, videos, character models, `docs/media/` and third-party material | `51093bdd6c6e5359c9876153336a5392404622ae` (branch `main`, 2026-12-24) | Fetched into `references/anime-character-studio/` by `node scripts/fetch-references.mjs anime-character-studio` (full upstream repo at `51093bd`; skill files copied from `skills/anime-character-studio/` to the folder root: `SKILL.md`, `agents/openai.yaml`, `references/`, `scripts/`, `assets/`, `LICENSE`, `LICENSE-SCOPE.md`; plus repo `README.md`, `docs/`, `tests/` whose media artwork is not MIT). The skill repo keeps only `INDEX.md`. |
| [SamG-Coder/ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree) — TreeGen Studio v2.33.0 | MIT (`LICENSE`); `tree-prompt/` English prompt model derives from Google BERT-Tiny (Apache License 2.0, `tree-prompt/LICENSE-2.0.txt`, `NOTICE.md`) | `00129e3` (release v2.33.0, 2026-12-29) | Fetched into `references/treegen-studio/` by `node scripts/fetch-references.mjs treegen`: upstream repo at `00129e3` (3,644 files — `src/`, `editor/`, `plugins/`, `docs/` Markdown + images, `examples/`, `test/`, `scripts/`, `tree-prompt/`, root `index.html`) plus release asset `TreeGen-Engines.zip` (SHA-256 `2bad0167f074a397db3775f1aba2d5cf7416337d42f5ca532610b5a7ff4af13c`: `dist/TreeGen.html` offline Studio, `dist/blender/` CLI generator + `species.json`, offline HTML docs, `scripts/bridge.js`). The skill repo keeps only `INDEX.md`. Distilled rules: `references/treegen-distilled.md`. |

## Authors, sources and inspiration

Who made what this skill draws on, and what each inspired here. Licenses are in the tables above; rules are rewritten in our own words. Compiled with AI assistance (Capy); every fetched file keeps its upstream `LICENSE`/notice.

| Author / owner | Project | What it inspired in this skill |
| --- | --- | --- |
| [w1379](https://github.com/w1379) | [Edinburgh Through-the-Lens](https://github.com/w1379/Edinburgh-Through-the-Lens) (MIT code / CC BY 4.0 assets) | The street-scale realism stack: prepare-cache → Blender-assemble → reopen-verify pipeline, wall-local `(u,d,z)` authoring, stable-hash seeds, `Quarry`/`Patina` attributes, coursed masonry, geometry-driven runoff atlas, wet-road coat recipe, sculpted HDRI light, Mist-pass atmosphere, render-only upgrade notes, verification receipts. Fetched source + `edinburgh-distilled.md`. |
| [SamG-Coder](https://github.com/SamG-Coder) | [TreeGen Studio / ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree) (MIT) | The default vegetation generator: recipe → tree with bark/leaf cards, LODs, wind weights, 2058 species, grass/flower/ivy/rock presets; Blender add-on + CLI workflow. Fetched source + kit + `treegen-distilled.md`. |
| [Avetis Zakharyan (azakhary)](https://github.com/azakhary) | [Humanoit](https://github.com/azakhary/humanoit) (MIT code/docs/skills; character data excluded) | Character-editor workflow and craft: likeness comparison discipline, hair silhouette-first grooming, face/body/garment fitting, game-engine material rebuild table, HDRI background math. Fetched full MIT source + docs + 12 skills + `humanoit-distilled.md`. |
| [Andrew DiZenzo (andrewtdiz)](https://github.com/andrewtdiz) | [anime-pilot](https://github.com/andrewtdiz/anime-pilot) (MIT except `prompt/`) | Anime-in-code method: measure drawings → number tables → headless render → `compare.py` overlay → fix the number; two-tone toon with coloured shade, outline, shader-drawn eyes, spring hair/cloth, acceptance views. Fetched skill + MIT project code. |
| [TY (ycwdjb599-hub)](https://github.com/ycwdjb599-hub) | [anime-character-studio](https://github.com/ycwdjb599-hub/anime-character-studio) (MIT skill files only) | Blender-native anime/stylized character from artwork or turnaround video: reference intake (clip / generated orbit / stills), head shape → finish → refine → verify a 360° turn, per-view visual targets, `studio.py`/`portrait.py`/`review.py` helpers. Fetched skill files. |
| [arjun988](https://github.com/arjun988) | blender-skills (MIT) | Skill-pack structure ideas: modifier stack, procedural seeds, LOD pipeline, asset audit, export verification, character/creature artist checklists. |
| [EL4CTEO](https://github.com/EL4CTEO) | blender-skills (MIT) | Blender 5.2/5.3 API notes, headless runner/exit codes, scene setup, hard-surface/retopology/PBR/QA/game-optimization/export/rigging/lighting/NPR/environment-kit outlines. |
| [capybala18](https://github.com/capybala18) | capybala-bpy-skill (MIT) | Headless bpy path resolution, scene package split, modification-location table, naming prefixes, component/semantic assembly checks, multi-`.blend` asset library. |
| [ProfRino](https://github.com/ProfRino) | Blender-MCP-Assembly-Skill (no license — ideas only) | Connection map before code, `size=2` cubes, bmesh directional beams, bounds/overlap verification, finalize/audit. |
| [grapeot](https://github.com/grapeot) | gpt_3d_skill (no license — ideas only) | Deterministic headless runs and log inspection, pack-all, structured collections, watertight curved terminations, multi-angle cameras, reference-sheet character workflow, rigging evidence tiers. |
| 丰川祥子 (this skill's owner) | Windpost (local reference project, not redistributed) | The original project this skill was distilled from: pipeline stages, character build scripts, bake/verify receipts, URP shaders, QA docs — cited, not redistributed. |

## Downloaded and read

| Repository | License | Commit reviewed | What was distilled into this skill |
| --- | --- | --- | --- |
| [arjun988/blender-skills](https://github.com/arjun988/blender-skills) | MIT | `7738b6a` (2026-12-28) | 95-skill pack. Reused concepts: `blender-modeler` (modifier stack, collections, cleanup), `procedural-modeling` (seed/variation/realize), `lod-pipeline` (budgets/validation), `asset-optimization` (audit), `export-pipeline` (verification matrix), `environment-artist` (modular kits/composition), `character-artist` (proportions/edge loops), `creature-artist` (anatomy/muscle flow), `cozy-wholesome-mood`. |
| [EL4CTEO/blender-skills](https://github.com/EL4CTEO/blender-skills) | MIT | `main` (raw files fetched 2026-12-28; full clone failed due to size) | 28 Blender 5.2 LTS/5.3 skills + 45 headless tools. Reused concepts: `blender-core` (runner/exit codes, data APIs, API migration), `blender-scene-setup` (origins, naming, collections, libraries), `blender-hardsurface-modeling` (bevel/boolean/normals stack), `blender-retopology-uv` (texel density, UV packing), `blender-pbr-materials` (ORM, color space, wear, decals), `blender-asset-qa` (profiles, defect triage, coverage), `blender-game-optimization` (budgets, LODs, texture memory), `blender-export-pipelines` (re-import verification, motion comparison), `blender-character-rigging` (Rigify, weights, stress poses), `blender-lighting-lookdev`, `blender-stylized-npr`, `blender-environment-kits`. |
| [capybala18/capybala-bpy-skill](https://github.com/capybala18/capybala-bpy-skill) | MIT | `main` (raw files fetched 2026-12-28; full clone failed due to size) | Headless bpy skill (Blender 5.1.2 verified). Reused concepts: Blender path resolution protocol; scene package split (`build/config/materials/geometry/layout/assertions/components/inspect`); modification location table; naming prefixes (`Mst_`, `Inst_`, `Lgt_`, `Env_`, `Mat_`); component table and semantic assembly checks; cross-task `AssetLibrary/manifest.json` + multiple `.blend` files; exposure/luma calibration; text/wear/decal planning; multi-view reconstruction ideas. |
| [ProfRino/Blender-MCP-Assembly-Skill](https://github.com/ProfRino/Blender-MCP-Assembly-Skill) | No license file found | `afad3b1` (2026-05-26) | Ideas only, rewritten in our own words: connection map before code; `size=2` cubes; bmesh directional beams; `transform_apply` inside loops; derive spans from verified bounds; subsurf overshoot; `verify_bounds`/`verify_overlap`; `finalize`/`audit_all`. No text or code copied. |
| [grapeot/gpt_3d_skill](https://github.com/grapeot/gpt_3d_skill) | No license file found | `d35e84a` (2026-10-17) | Ideas only, rewritten in our own words: deterministic headless runs and log inspection; `bpy.ops.file.pack_all()`; structured collections; watertight curved terminations; multi-angle cameras from bounds; observed pitfalls (inverted solidify, canopy occlusion, wrapper exit 0); reference-sheet character workflow; rigging evidence tiers; source-model preservation; shareable HTML handoff. No text or code copied. |

## Further reading (not downloaded or reviewed here)

- [ifBars/blender-agent-studio](https://github.com/ifBars/blender-agent-studio)
- [sandraschi/blender-mcp](https://github.com/sandraschi/blender-mcp)
- [agmmnn/awesome-blender](https://github.com/agmmnn/awesome-blender)
- [threedle/ll3m](https://github.com/threedle/ll3m)
- [wojtryb/Procedural-Building-Generator](https://github.com/wojtryb/Procedural-Building-Generator)
- [alexderbin/sketch3d-blender-architecture](https://github.com/alexderbin/sketch3d-blender-architecture)
- [vvoovv/bcga](https://github.com/vvoovv/bcga)
- [zorrobyte/asset-studio](https://github.com/zorrobyte/asset-studio)
- [shotah/penguin_pass](https://github.com/shotah/penguin_pass)

## Clone attempts that failed

Full `git clone` failed with `fatal: fetch-pack: invalid index-pack output` for these large repositories:

- `EL4CTEO/blender-skills` — key `SKILL.md` / reference files were fetched via raw GitHub and reviewed; full repo not cloned.
- `capybala18/capybala-bpy-skill` — `SKILL.md`, `README.zh-CN.md` and `LICENSE` were fetched via raw GitHub and reviewed; full repo not cloned.
- `jzubielik/blender-asset-pipeline` — not reviewed (no license file found; 1 star).
- `azakhary/humanoit` — `git clone --depth 1` and the codeload tarball both timed out on 2026-12-30 (~80 KB/s), so the docs/skills were first fetched as raw files via the GitHub tree API. It is now fetched in full (commit `9590657`, ≈21 MB tarball) by `scripts/fetch-references.mjs humanoit`; the `public/` web assets come with it and the character data is installed by `npm run setup:local` under publisher terms.

If one of them is needed later, fetch individual raw files or use the GitHub API instead of a full clone.

## License rule

- Keep the source URL, license and commit in this file whenever a rule is added from an external repository.
- Do not paste unlicensed repository text or code into this skill. Distill the idea and rewrite it.
- MIT content may be reused with attribution; keep the copyright/license notice when substantial portions are copied.
- Project-specific references (Windpost, forest cabin) are cited as local reference implementations, not redistributed here.
- Reference projects are not stored in this repository: `scripts/fetch-references.mjs` downloads them from upstream at the pinned commits into `references/<name>/` on first run, next to each `INDEX.md`.

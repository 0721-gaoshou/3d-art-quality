# Humanoit 1.7.0 — fetched reference project

Upstream: [github.com/azakhary/humanoit](https://github.com/azakhary/humanoit) — **Humanoit 1.7.0**, commit
`9590657` (2026-12-30). License: **MIT** for original code and documentation; it **excludes** models, data,
artwork, media and third-party material (see `LICENSE`, `LICENSES.md` in the fetched folder). Distilled rules
live in `../humanoit-distilled.md`.

This folder is **populated on first run** — the skill repository keeps only this INDEX note and the link:

```sh
node scripts/fetch-references.mjs humanoit      # from the skill root; ≈21 MB, commit 9590657
```

`--force` re-downloads. The fetch installs the **complete upstream repository** at that commit — the editor
application, its `public/` web assets, tests, docs, skills and MCP server — so nothing is half-copied.

## What the fetch installs

| Path | What |
| --- | --- |
| `src/` | The editor application source: `app/`, `body/`, `face`/`head`, `hair-studio/`, `clothing/`, `conform/`, `rig/`, `skin/`, `posing/`, `motion/`, `metahuman/`, `portrait/`, `precision/`, `platform/`, `accessories/`, `extras` |
| `public/` | Web assets the build needs: wasm solvers (AnyHair, MediaPipe), thumbnails, artwork, licence pages (non-MIT — fetched from upstream, do not redistribute) |
| `docs/` | Editor guide, face fidelity, hair, garment fit, game-engine materials, MetaHuman import, reference fit, scene backgrounds, prompted motion, packages, local setup, Companion, browser/MCP, triage, translations, `shirt-sleeves.json`, images |
| `skills/humanoit-*/` | The upstream 12 character skills: `body`, `face`, `face references/style`, `hair` (+ `author`, `beard`, `photo`, `workflow`), `clothing` (+ `materials`, `packages`, `room-cut`), `fitting` (+ `first-pass`, `measure`), `hands`, `feet`, `smoothing`, `anime`, `stylization`, `tripo`, `wizard` |
| `mcp/` | `SKILL.md` + the local MCP server code (`server.mjs`, `bridge.mjs`, `discovery.mjs`, `paired-editor.mjs`) |
| `tests/`, `scripts/`, `services/`, `companion/`, `deploy/`, `examples/`, `community/` | Upstream test suite, build/QA scripts, local services, native Companion helper, web deploy, Godot anime example, community packs |
| root | `package.json`, `package-lock.json`, `vite.config.js`, `tsconfig.json`, entry HTML pages, `Humanoit.cmd`/`.sh`, `AGENTS.md`, `AUTHORS`, `CONTRIBUTING.md`, `SECURITY.md`, `README.md`, `LICENSE`, `LICENSES.md` |

Humanoit is an open-source browser 3D character editor (Three.js): body/face controls, strand-based hair
grooming, pattern-based garment design with cloth simulation, animation library, and export to rigged GLB,
game-ready GLB, VRM 1.0/0.0, OBJ, material maps, measurements CSV and character sheets. Its local MCP server
lets an assistant drive a paired editor (`mcp/SKILL.md`, `mcp/server.mjs`, `docs/browser-and-mcp.md`).

## Run it

Requirements: Node.js 22.12+, desktop Chrome or Edge. From this folder:

```sh
npm ci                   # installs the locked dependencies (20 + 8 dev packages)
npm run setup:local      # asks where to save characters, accepts publisher terms, downloads + checks ~83 MB of data, sets HUMANOIT_PREVIEW_HOME in .env.local
npm run dev              # builds (~45 s) and opens http://localhost:5848/editor
```

First use downloads about 83 MB of character data under publisher terms; after that everything is local and
works offline. `Humanoit.cmd` (Windows) / `Humanoit.sh` (Linux) wraps the setup. Native tools (cloth
simulation, photo hair, beard solving) need **Companion**; the browser preview works without it. Keep
projects, references and exports in a private folder outside any checkout; nothing is uploaded unless cloud
generation is explicitly used.

## License facts that matter (from `LICENSES.md`)

- MIT covers original code, documentation and three `Soft Porcelain v1` maps (`color.png`, `gray.png`, `normal.png`). It **excludes** models, data, artwork, media and third-party material.
- MetaHuman `.mhpkg` import and character geometry/rig/textures: Epic / Unreal Engine terms. VRM export permissions: author-only, noncommercial, no redistribution.
- SAFE-Hair photo hair: internal noncommercial research only. AnyHair v1.3.0 and GroomLab curl maths: Apache-2.0. Stocking and textile detail packages: third-party, pending review, not redistributable.
- The fetched `public/` binaries/artwork and all character data are **not** part of the skill repository; never copy character models, textures or exports into the skill or ship them as our own work.

## Reading order

1. `../humanoit-distilled.md` — the transferable craft (likeness comparison, hair silhouette-first, face/body/garment fitting, engine export, HDRI backgrounds).
2. `docs/game-engines.md` — what survives in GLB/VRM and what the engine must rebuild (SSS, clear coat, `COLOR_0`, normal green flip, masked-hair cutoffs).
3. `docs/hair.md` + `skills/humanoit-hair/` + `src/hair-studio/` — the hair workflow in depth.
4. `skills/humanoit-fitting/SKILL.md` — the comparison and judgment discipline used across all parts.
5. `docs/face-fidelity.md`, `skills/humanoit-face/`, `skills/humanoit-clothing/`, `docs/garment-fit.md`, `src/clothing/`, `src/conform/` — per-part detail.
6. `mcp/SKILL.md` + `docs/browser-and-mcp.md` + `mcp/server.mjs` — driving the editor from an assistant.

# anime-pilot — fetched reference project

Upstream: [github.com/andrewtdiz/anime-pilot](https://github.com/andrewtdiz/anime-pilot) — branch `mainline`,
commit `acd77b1dc71295ae664a1c0c40779b85bf34cda2` (2026-12-26). License: **MIT** (`LICENSE`), **except** the
reference drawings in `prompt/` (not covered by the MIT grant). Distilled rules live in `../anime-pilot/`'s
`SKILL.md` and `references/`.

This folder is **populated on first run** — the skill repository keeps only this INDEX note and the link:

```sh
node scripts/fetch-references.mjs anime-pilot      # from the skill root; ≈2.5 MB, commit acd77b1
```

`--force` re-downloads. The fetch installs the **complete upstream repository** at that commit, and copies the
skill files out of `.claude/skills/anime-character-in-code/` to this folder's root so `SKILL.md`,
`references/` and `scripts/compare.py` sit next to this INDEX.

## What the fetch installs

| Path | What |
| --- | --- |
| `SKILL.md` | The method: measure a drawing → write number tables → compute every part → render headless → overlay the render on the drawing → change the number that is wrong. Reading order, build order, what makes a character read as anime, working rules, acceptance views |
| `references/iterate.md`, `shading.md`, `face.md`, `body.md`, `clay.md` | Adjust loop, two-tone shading/outline/eye shader, face proportions, body/hair/cloth/rig, Clay Engine notes |
| `scripts/compare.py` | `measure` a drawing, `overlay` a render on it, `sheet` labelled side-by-sides (Pillow only) |
| `clay.json`, `models/`, `src/`, `main.ts`, `tools/`, `tests/`, `assets/textures/`, `tsconfig.json` | The Clay Engine project itself: 253k-triangle character computed from number tables, player/toon/springs, tools, tests, textures |
| `prompt/` | The reference drawings the character was measured from (11 files) — excluded from MIT; fetched from upstream for local use only, do not redistribute |
| `docs/` | Making-of stills |
| `.claude/skills/anime-character-in-code/` | Upstream copy of the skill (the fetch also copies it to the folder root) |
| `README.md`, `LICENSE` | Upstream readme and MIT notice |

The upstream project is a finished anime character built entirely from code in **Clay Engine**
(clayengine.com, Clay 0.5.8, TypeScript). The skill `anime-character-in-code` is engine-agnostic (three.js,
Unity, Godot, Unreal, Blender scripts, Clay).

## Use it

```sh
python references/anime-pilot/scripts/compare.py measure ref.png --height 1.70 --rows 20
python references/anime-pilot/scripts/compare.py overlay ref.png render.png out.png
python references/anime-pilot/scripts/compare.py sheet out.png 5 320 a=one.png b=two.png c=three.png
```

Needs Python with Pillow. `ref.png@x0,y0,x1,y1` crops one figure out of a sheet. `clay run` in this folder
needs Clay CLI 0.5.8 installed (the engine is not bundled).

Use it when a character is **stylized anime / cel-shaded and built in code**; for a finished realistic/anime
humanoid from professional assets use VRoid/Quaternius or Humanoit (`references/humanoit/`) instead. It pairs
well with `references/character-reference-workflow.md` and the Characters section of `SKILL.md`.

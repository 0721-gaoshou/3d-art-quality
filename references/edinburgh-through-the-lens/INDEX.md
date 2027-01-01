# Edinburgh Through-the-Lens — fetched reference project

Upstream: [github.com/w1379/Edinburgh-Through-the-Lens](https://github.com/w1379/Edinburgh-Through-the-Lens),
commit `1bc5166` (2026-12-15). A GPT-6.3 Astra + Codex + Blender 5.2 LTS procedural reconstruction of
Edinburgh's Old Town (Waverley Bridge → Cockburn Street → Royal Mile): 14 stills, a 44 s camera-reel film,
two 360° panoramas, built entirely from Python scripts.

This folder is **populated on first run** — the skill repository keeps only this INDEX note and the link:

```sh
node scripts/fetch-references.mjs edinburgh      # from the skill root; ≈56 MB, commit 1bc5166
```

`--force` re-downloads. The fetched tree is the upstream repository (source, docs, survey, sound, license
files); the Poly Haven texture set (≈300 MB, SHA-256 verified) is downloaded separately by upstream's own
tool: `cd references/edinburgh-through-the-lens && python tools/assets.py` (or pass `--assets` to the fetch
script). Distilled, reusable rules live in [`../edinburgh-distilled.md`](../edinburgh-distilled.md); this
folder is the raw source to read when a concrete pattern is needed.

## License (keep these with any reuse)

- **Code and documentation: MIT** — see `LICENSE` in the fetched folder. Reuse/modify/commercial OK, keep the copyright and permission notice.
- **Original 3D models, scene design, renders, film, arrangement, mix: CC BY 4.0** — attribution + indicate changes (`LICENSES/CC-BY-4.0.txt`).
- Third-party inputs (OpenStreetMap ODbL, Scottish Public Sector LiDAR OGL v3.0, OSTN15, fonts, Poly Haven CC0 materials, sounds) keep their own licenses — see `THIRD_PARTY.md`.
- Do not re-publish the fetched source as your own work.

## What the fetch installs

| Path | Contents |
| --- | --- |
| `src/` | 242 Python modules (~40,900 lines) + `book.html`, `shutter.c`, `ngx.ps1` — all modelling, materials, weather, lights, cameras, verification |
| `tools/` | `build.py` (28-part pipeline → cache → Blender → verify), `assets.py` (Poly Haven fetch + SHA-256), `preview.py` |
| `docs/` | `prompt.md` (creative brief), `process.md` (90-round trial-shot log), `verification.md` (rebuild receipts), `survey.md`, `camera.md`, `film.md`, `gallery/` (stills) |
| `manifests/` | `materials.json` (Poly Haven asset list with SHA-256), `selection.json` (curated print order) |
| `Edinburgh/Manifest.json` | Per-plate resolution, focal length, f-stop, focus, samples |
| `survey/` (≈34 MB) | `town.osm`, LiDAR DSM/DTM `.npy`, OSTN15 grid `.tif`, `mound.npz` — geodata inputs for `src/geography.py` |
| `sound/` (≈14 MB) | Camera-reel mix WAV + samples |
| `materials/` | `type/` fonts; the 68 Poly Haven CC0 files are fetched by `tools/assets.py` (≈300 MB, `python tools/assets.py check` → `Verified 68/68`) |
| `LICENSE`, `LICENSES/`, `THIRD_PARTY.md`, `README.md`, `README.en.md`, `AGENTS.md`, `requirements.txt` | Licenses, overviews, build instructions, pinned Python 3.12 dependencies |

## Reading order (when you need the concrete pattern)

1. `docs/prompt.md` → `docs/process.md` → `AGENTS.md`: how the work was directed and iterated.
2. `tools/build.py`: the 28 `PARTS`, cache → Blender → verify pipeline, never-overwrite rule.
3. `src/craft.py`: `File`/`Mesh`/`Wall` primitives, pickle cache records, stable `blake2b` seeds, shapely + earcut.
4. `src/blend.py`: reading cache records into Blender (face attributes `Quarry`/`Patina`, `Meters` UV, prototypes/COPY, FONT lettering, bevel modifier, compressed save).
5. `src/stone.py`, `src/weather.py`: coursed masonry + runoff weather atlas.
6. `src/finishes.py`, `src/roadsurface.py`, `src/rainbed.py`: metric Cycles node graphs, wet-road response, puddle films.
7. `src/lens.py`, `src/verify.py`: cameras/atmosphere/Cycles settings and reopen assertions.

## Rebuild (needs Blender 5.2 LTS; ≈3 GB free disk; network only for the material download)

```sh
pip install -r requirements.txt
python tools/assets.py               # fetch + verify the 68 Poly Haven files (once)
set BLENDER=<path-to-blender>        # Blender 5.2
python tools/build.py prepare        # 28 district caches + weather atlas + blocking
python tools/build.py prints         # Waverley Bridge - Prints.blend (14 scenes) + verify
python tools/build.py reel           # The Flowers of Edinburgh - Camera Reel.blend (1000 frames) + verify
python tools/build.py preview --view 06
```

Generated `.blend`, `cache/`, `plates/`, `logs/` stay outside the source tree by design (`.gitignore`).

# anime-character-studio — fetched reference project

Upstream: [github.com/ycwdjb599-hub/anime-character-studio](https://github.com/ycwdjb599-hub/anime-character-studio)
— branch `main`, commit `51093bdd6c6e5359c9876153336a5392404622ae` (2026-12-24). License: **MIT for the skill
files only** (`SKILL.md`, `agents/openai.yaml`, `references/`, `scripts/`, `assets/copper.json`,
`assets/indigo.json`) — see `LICENSE-SCOPE.md`. The A-Jian artwork, renders, videos, character models,
`docs/media/` and third-party material are **not** covered and are not redistributed by the skill.

This folder is **populated on first run** — the skill repository keeps only this INDEX note and the link:

```sh
node scripts/fetch-references.mjs anime-character-studio      # from the skill root; ≈3.6 MB, commit 51093bd
```

`--force` re-downloads. The fetch installs the **complete upstream repository** at that commit and copies the
skill files out of `skills/anime-character-studio/` to this folder's root, so `SKILL.md`, `references/`,
`scripts/`, `assets/` sit next to this INDEX.

## What the fetch installs

| Path | What |
| --- | --- |
| `SKILL.md` | Workflow: language/first reply, reference intake (send a clip / generate an 8–10 s head orbit / images only), build & review (shape → finish → refine → verify), stop conditions |
| `references/inputs.md` | Reference intake: what each picture establishes, what is inferred, asking before generating views, handling video frames |
| `references/quality.md` | Visual targets per view (front 95%, 30°/45° 90%, 60°/90° 85%, back/hair 85%, finish 90%, floor 80% per reliable view), per-round iteration, when to stop; never invent a likeness score |
| `references/craft.md` | Head troubleshooting: registration, cross sections, gaze and lids, hair/ear overlap, skin and motion |
| `references/body.md` | Full character and motion |
| `references/tools.md` | Local helpers: `studio.py doctor|sample|compare|viewer`, `portrait.py`, `review.py` with exact commands |
| `references/locale/{zh,en,ja,ko}.md` | Opening, choices, copyable turnaround-video prompt and review wording per language |
| `scripts/studio.py` | Stdlib CLI: `doctor`; `sample` a turnaround video into frames + contact sheet; `compare` an aligned reference/render pair (`rows.csv`, `overlay` HTML); `viewer` builds an HTML orbit viewer / MP4 from render frames |
| `scripts/portrait.py` | Builds a new two-bone head study (Head + Neck) from a JSON profile in a fresh background Blender process: face half-width units, editable eyes/nose/chin/lips, hair styles `knot|double|bob|cap|none`, custom props `Blink.L`, `Blink.R`, `Gaze`, `LookUp`, `Smile`, `Talk`, saved `Design.json` |
| `scripts/review.py` | Reopens a `.blend` read-only, renders orthographic Cycles CPU views at given angles (`--angles`, `--tilt`, `--expressions`, `--only-orbit --orbit 192` spin, `--audit-only`), writes `review.json` with dependency/driver audit |
| `assets/copper.json`, `assets/indigo.json` | Two original starter head profiles (starting points only) |
| `skills/anime-character-studio/`, `docs/`, `tests/`, `README.md`, `LICENSE`, `LICENSE-SCOPE.md` | Upstream layout (skill files also copied to this folder's root), README translations + media (not MIT), `tests/smoke.py` |

"让画里的角色在 Blender 里动起来" — builds a rigged, editable stylized 3D character or head in **Blender**
from user artwork, a turnaround video, or both, with multi-angle fitting and real render checks. Tested on
Blender 5.1.2; local helpers need Python 3.10+ and FFmpeg/ffprobe (or `BLENDER_BIN` / `FFMPEG_BIN` /
`FFPROBE_BIN`).

## Quick commands (from this folder)

```sh
python scripts/studio.py doctor
python scripts/studio.py sample "input/turn.mp4" "run/picks" -n 25
blender -b --factory-startup --disable-autoexec --python-exit-code 11 -P scripts/portrait.py -- run/study.blend --profile assets/indigo.json
blender -b --factory-startup --disable-autoexec run/study.blend --python-exit-code 11 -P scripts/review.py -- run/check --angles 0 30 -30 45 -45 60 -60 90 -90 180 --tilt --expressions
blender -b --factory-startup --disable-autoexec run/study.blend --python-exit-code 11 -P scripts/review.py -- run/spin --only-orbit --orbit 192 --samples 8 --size 640
python scripts/studio.py compare input/aligned.png run/check/yaw-45.0.png run/overlay
```

Use it for a **stylized/anime character or head built in Blender from the user's artwork or a turnaround
video**; compare with `references/anime-pilot/` (engine-agnostic measure → number tables → toon shading).
Not for realistic characters: use VRoid/Quaternius or Humanoit (`references/humanoit/`).

# Scene Packages, Naming and Multi-.blend Asset Library

Optional deep dive for `SKILL.md`. Read this when a project will be iterated over multiple rounds, when several `.blend` assets must be reused across scenes, or when a single generator script is becoming hard to edit.

Distilled from `capybala18/capybala-bpy-skill` (MIT) and `EL4CTEO/blender-skills` (MIT).

> Renders in this package flow run only when the human explicitly asks for them; the default modeling loop is render-free.

## 1. Scene package split (for multi-round projects)

For a one-off small prop, a single `build_<asset>.py` is fine. For a medium/large or iterated project, split into a package so a change touches one file:

```text
<Task>_pkg/
  build.py          # entry: assemble (+ render only when the human asks); almost never edited
  config.py         # all tunable parameters: TASK, PRESET, OUT_DIR, CAMERA, PROPORTIONS, PLACEMENTS
  materials.py      # build_materials() -> name -> Material; all materials live here
  geometry.py       # make_xxx(mats) factories: build masters only, no placement
  layout.py         # build_scene(mats): placement/instancing only, no geometry
  assertions.py     # verify_scene(): semantic checks only
  components.json   # component table: stable IDs, levels, dimensions, materials, attachment
  inspect.py        # optional scene inspection; not part of render flow
```

Rules:

- One-way dependencies: `build` → `config`, `materials`, `layout`, `assertions`; `layout` → `config`, `geometry`; `geometry` → `config`. No reverse or circular imports.
- No scattered magic numbers: dimensions, energies, coordinates and colors live in `config.py` or named constants at the top of the relevant factory. Grep the constant name to find every use.
- Each file starts with a `# KEYWORDS:` comment for search.
- Single responsibility: `make_xxx` builds a master in local coordinates with origin at ground contact and verifies orientation; `layout` only places instances; `assertions` only verifies.
- Prefer relative anchors over absolute coordinates for anything attached to another object (`anchor()` / `relative_loc()`); only isolated scene subjects use absolute coordinates.
- Keep a `SPEC-PLAN.md` (or equivalent) with the approved brief and component table; update it when the brief changes so it survives context compaction.

### Modification location table

| User says… | Change only this file | What to change |
| --- | --- | --- |
| Too dark/bright, mood wrong | `config.py` | preset or `PRESET_OVERRIDES` (±20% around the calibrated recipe) |
| Camera too far/angle wrong | `config.py` | `CAMERA` dict (loc/target/lens/fstop) |
| Color/material wrong | `materials.py` | the matching `Mat_*` parameters |
| That object's shape is wrong | `geometry.py` | the matching `make_xxx()` function |
| Position/orientation/count wrong | `config.py` `PLACEMENTS` (data); complex logic → `layout.py` | add/remove/edit one dict entry |
| Proportions ugly | `config.py` `PROPORTIONS` + geometry constants | regenerate with the chosen proportion system; don't hand-fill |
| Preview render too slow | no file change | run with `--calib` / low resolution/samples |
| Assertion false positive / new check | `assertions.py` | add one check |
| Component table wrong | `components.json` | fix IDs, dimensions, materials, attachment |

One round = one direction; patch the target file, rerun the quick calibration, then the full render. Do not regenerate the whole package to change one light energy.

## 2. Naming prefixes

| Layer | Rule | Example |
| --- | --- | --- |
| Blender objects | Prefix by role: `Mst_` master, `Inst_<Master>_<NN>` instance, `Lgt_` light, `Env_` environment; hero objects may use semantic names | `Mst_StreetLamp`, `Inst_StreetLamp_03`, `Lgt_Sun`, `Env_Ground` |
| Materials | `Mat_<Use>`; variants `_v<N>` | `Mat_Glass`, `Mat_CarPaint_v2` |
| Python functions | Factory `make_<asset>`; placement `place_<asset>` or `build_scene`; materials `build_materials`; assertions `verify_scene` / `assert_<semantic>` | `make_traffic_light`, `assert_axis_perp` |
| Files | Package `<task>_pkg/` (snake_case); single-file `build_<task>.py`; probe `probe_<topic>.py` | `pudong_tower_pkg/` |

Also useful: `SM_` static mesh, `SK_` skeletal mesh, `M_` material, `T_<Name>_BC`, `_N`, `_ORM` textures; preserve bone side suffixes `.L` / `.R`. Avoid single-letter variable names for dimensions; reserve module aliases (`T`, `M`, `DL`, etc.) for their modules.

## 3. Component table and semantic assembly checks

Before building a complex object, write a component table with stable IDs (`A-1`, `A-2`, `A-2.1`…), hierarchy levels, dimensions, material, edge treatment (bevel radius or explicit "sharp"), attachment method (gravity, side-attached, joint/coaxial), and inset margins for embedded parts. For a complex mechanical/building subject, go deep enough that each real separable part has its own entry; stop when a part is genuinely one piece.

Checks to run:

- Orientation: front/up/axis conventions; paired components that are the same design are mirrored from one parameter set, not guessed twice.
- Attachment contact: attached parts touch the host surface; side-attached parts declare host and stand-off; joint/coaxial parts (brake caliper on disc, hub through knuckle, tire on rim) declare host and fit envelope.
- Floating/interpenetration: AABB is a filter, not a conclusion; use BVH or targeted checks for coaxial assemblies. Mark intentional joints so they are not reported as floating.
- Inset margins: embedded screens/panels/plates keep equal margins on the relevant sides; assert the margins rather than eyeballing.
- Edge treatment: every exposed edge has a deliberate bevel/round radius (small handheld 1–3 mm, furniture/appliance 2–5 mm, architecture 5–20 mm) or an explicit sharp-edge reason.
- Random perturbation: use a fixed seed for placement/rotation/scale jitter so reruns are reproducible.

## 4. Cross-task asset library (multiple `.blend` files)

When several validated assets should be reused across scenes, keep a library folder outside any single task package:

```text
<Project>/
  AssetLibrary/
    manifest.json          # single source of truth
    <asset>.blend          # one validated asset per file
    <asset>.blend
```

`manifest.json` records at least: `name`, `blend_path`, `object_names`, `dims_m`, `created_at`, `license`, `status`. Read the manifest to list assets; do not guess filenames with `os.listdir()`.

Rules:

- Only validated, finished assets enter the library. WIP stays in `Studies/` or the task package.
- Use semantic lowercase snake_case names (`truck`, `stop_sign`, `road_straight`), not task codes or serial numbers.
- Save an asset as its own `.blend` (selected objects + materials/mesh data), not by saving the whole scene. Update the manifest atomically.
- Append into a new scene with `bpy.data.libraries.load(path, link=False)`. Snapshot `before = set(bpy.data.objects.keys())`, assign `data_to.objects` inside the `with` block, then compute `imported = [bpy.data.objects[n] for n in sorted(set(bpy.data.objects.keys()) - before)]`; assert `imported` is non-empty. Do not rely on `data_from` / `data_to` after the `with` block.
- For a whole existing scene, `bpy.ops.wm.append(filepath=..., directory=..., filename=...)` needs `directory` to point to the object layer inside the file (`<file.blend>/Object`); otherwise it raises `nothing indicated`.
- Reuse a master once and instance it for repeats; do not append the same asset once per placement (duplicates mesh data).
- Copying the `AssetLibrary/` folder to another project should be enough to reuse it; keep paths relative to the library root.

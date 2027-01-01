# LOD and Export Verification Matrix

Optional deep dive for `SKILL.md`. Read this before generating LODs, exporting to an engine, or writing delivery documentation.

Distilled from `arjun988/blender-skills` (MIT) and general game-asset practice.

## 1. LOD pipeline

Generate LOD1..N only after LOD0 is approved. Keep LOD0 as the source of truth.

| LOD | Tris vs LOD0 | Keep | Screen-size starter (UE-like) |
| --- | --- | --- | --- |
| LOD0 | 100% | Full detail | 1.0–0.5 |
| LOD1 | 40–60% | Major forms | 0.5–0.25 |
| LOD2 | 15–30% | Silhouette | 0.25–0.1 |
| LOD3 | 5–10% | Blob/impostor candidate | 0.1–0.0 |

Tune per asset importance and camera distance. A hero building can use a higher LOD1 ratio (for example 30–40% when the far view still fills a large part of the frame).

### Generation methods

- Planar/collapse decimate — fast props and hard-surface pieces.
- Manual retopo low — hero characters, vehicles, hero props.
- Delete interiors/small parts — buildings, vehicles, anything hidden at distance.
- Bake normals from LOD0 → low — when surface detail must move to texture.

### Validation checklist

- [ ] Silhouette matches at the intended distance.
- [ ] No major holes, inverted normals, or zero-area faces.
- [ ] UVs still valid (or rebaked); no stretched/degenerate UVs.
- [ ] Material slots consistent across LODs; no unexplained slot-count changes.
- [ ] Vertex colors/UVs needed by the shader are preserved.
- [ ] LOD transitions planned (screen-size percentages, hysteresis, optional cross-fade).
- [ ] Skeleton/bone names preserved for rigged assets; weights transferred and tested.

### Naming

```text
SM_Asset_LOD0
SM_Asset_LOD1
SM_Asset_LOD2
```

Collection: `COL_LODs_<Asset>`. GLB: `<Asset>_LOD1.glb`. Hide non-active LODs in the master `.blend`.

## 2. Pre-export gate

Required before export:

- Asset optimization/QA pass; triangle/material/texture budgets checked.
- Transforms applied on export objects; scale `(1,1,1)`; rotation `(0,0,0)` unless intentionally parented.
- Textures packed or paths verified; color spaces correct.
- LOD visibility correct; only intended LODs exported.
- No cameras/lights/helpers in the export selection.
- Collision separated from render geometry.
- Export from a copy; master `.blend` untouched.

## 3. Export verification matrix

| Check | Method |
| --- | --- |
| Scale | Measure a known dimension in the target engine; confirm metres vs centimetres (Unreal uses cm) |
| Pivot | Verify floor contact, grip point, or origin at base center |
| Forward axis | Compare to engine convention; document it |
| Normals | Check shading in engine; no flipped faces; tangents valid if exported |
| Materials | Verify slot count, texture color spaces, alpha/double-sided, vertex colors |
| Animation | Play action in engine; check loop seams, root motion, foot/prop contact |
| Collision | Import `COL_` mesh separately; test player capsule, stairs, doors |
| LODs | Check transitions, popping, material consistency, skeleton/bone names |

## 4. Format selection

| Format | Best for |
| --- | --- |
| FBX | Unreal, legacy Unity, animation |
| glTF/GLB | Web, Godot, modern Unity |
| OBJ | Static mesh interchange (no rig) |
| USD | Pipelines, VFX, multi-asset scenes |
| Alembic | VFX caches, sculpt animation |

### FBX game defaults

```text
Scale: 1.0
Apply Scalings: FBX All
Forward: -Z Forward
Up: Y Up
Apply Unit: ON
Mesh: ON
Armature: ON (if rigged)
Bake Animation: ON (if animated)
Path Mode: Copy (embed textures)
```

Confirm in the target engine; do not assume defaults work for every engine/project.

### glTF/GLB

- Format: GLB (single file) or glTF Separate.
- Include: selected objects; +Y up; embedded textures.
- Draco only if the target engine supports it.
- Export active vertex color as `COLOR_0`; keep raw AO as `_AO` if the shader needs it.
- Export tangents only when UVs are valid; degenerate UVs/zero-area faces can produce zero-length tangents and validator errors.
- Run Khronos glTF Validator and `gltf-transform inspect`; re-import into a fresh scene and render a comparison.

## 5. Engine notes

- **Unreal:** confirm unit scale (UE cm vs Blender m); import normals/tangents; separate collision mesh; LOD naming for auto-LOD (`SM_Asset_LOD0`); check Nanite/Lumen compatibility if enabled.
- **Unity:** scale 1.0 is usually correct; glTF preferred for modern pipelines; Humanoid rig mapping for characters; check `LODGroup`, material slots, lightmap UVs.
- **Godot:** glTF/GLB preferred; +Y up default; verify material/vertex-color import.

## 6. Collision export

1. Export render mesh separately from collision.
2. Collision: simple convex or box; low-poly; no materials.
3. Name `SM_Asset_COL` or `COL_<Asset>_<Part>`.
4. Apply transforms before export.
5. Match scale/origin; test player capsule, stairs, doors, windows, roof slopes; add trigger volumes for interaction; set physics materials (friction/bounce).

## 7. Animation export

- One action per export file, or document the action list.
- Sample rate: 30 fps default.
- Bake constraints before export.
- Include armature + skinned mesh in the same file.
- No unapplied scale on the rig.
- Preserve skins; static surface-color bakes may be usable, but pose-dependent self-shadow bakes are not valid for arbitrary deformation.

## 8. Delivery documentation template

```markdown
## Export Package: [Asset Name]

**Format:** GLB / FBX
**Scale:** 1 Blender unit = 1 metre
**Forward:** +Y / -Z (document actual)
**Files:**
- <Asset>.glb
- <Asset>_LOD1.glb
- Textures/...

**Import Notes:**
- [Engine-specific steps]

**Validation:** PASS — [date] — Khronos validator 0 errors
```

Keep the delivery doc next to the asset (root `README.md` or `Docs/QA.md`) and update it after every export.

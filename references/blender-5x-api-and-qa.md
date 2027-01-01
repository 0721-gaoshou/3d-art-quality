# Blender 5.x API, QA and Export Verification

Optional deep dive for `SKILL.md`. Read this when a bpy script hits a version-specific error, before a large QA pass, or when an exported file must be verified independently.

Distilled from `EL4CTEO/blender-skills` (MIT, Blender 5.2 LTS / 5.3) and `capybala18/capybala-bpy-skill` (MIT, Blender 5.1.2). Verify claims on the running build; use `hasattr` / `dir()` / `bl_rna` when unsure.

## 1. Blender 5.x API changes to remember

| Area | Old / trap | Current |
| --- | --- | --- |
| Auto smooth | `mesh.use_auto_smooth`, `auto_smooth_angle` | Removed (4.1). Use `bpy.ops.object.shade_smooth_by_angle(angle=...)` or the "Smooth by Angle" modifier asset. |
| Split normals | `mesh.calc_normals_split()`, `loop.normal` | `mesh.corner_normals` (read-only), `mesh.normals_domain`; custom normals work directly with `mesh.normals_split_custom_set(...)`. |
| Boolean solver | `FAST` | `FLOAT`; solvers `EXACT` (default), `FLOAT`, `MANIFOLD` (4.5+). Use `MANIFOLD` on closed manifold operands; `FLOAT` is sensitive to coplanar faces. |
| Materials | `material.use_nodes = True` | Deprecated (5.0); new materials already have Principled + Output. Find nodes by `node.type == "BSDF_PRINCIPLED"`, not localized display names. |
| Principled sockets | `Subsurface`, `Specular`, `Transmission`, `Coat`, `Sheen`, `Emission` | `Subsurface Weight`, `Specular IOR Level`, `Transmission Weight`, `Coat Weight`, `Sheen Weight`, `Emission Color`; `Thin Wall` (5.2). |
| Transparency | `material.blend_method`, `shadow_method` | `material.surface_render_method = "DITHERED" / "BLENDED"`; `shadow_method` removed; use `visible_shadow` on the object. |
| EEVEE | `BLENDER_EEVEE_NEXT` | `BLENDER_EEVEE` (5.0). |
| Render output | `image_settings.file_format = "FFMPEG"` alone | Set `image_settings.media_type` (`IMAGE` / `MULTI_LAYER_IMAGE` / `VIDEO`) before `file_format`. |
| Color management | Filmic default | AgX default (4.0); views include Standard, AgX, Khronos PBR Neutral, ACES, Filmic. |
| Compositor | `scene.node_tree`, `scene.use_nodes` | `scene.compositing_node_group = bpy.data.node_groups.new(n, "CompositorNodeTree")` (5.0); 5.3 uses `scene.compositor_effects`. |
| Geometry Nodes inputs | `mod["Socket_2"] = 1.0` | `mod.properties.inputs.Socket_2.value = 1.0`; `.type = "ATTRIBUTE"`; `.attribute_name` (5.2). Look up sockets by name, not identifier. |
| Actions | `action.fcurves`, `action.groups` | Slotted/layered actions; `anim_utils.action_ensure_channelbag_for_slot(action, slot)`; set `animation_data.action_slot`. |
| Bones | `bone.layers`, `bone.select` | Bone collections (`arm.collections.new("FK")`), `pose_bone.select` / `edit_bone.select*`. |
| UV selection | Per-UV-map selection | Shared `.uv_select_*` attributes; `bm.uv_select_flush()`; use `*_ensure()` functions. |
| Background GPU | `gpu` module | `gpu.init()` required in `--background` (5.2). |
| Image color space | `colorspace_settings.name` | Still valid; 5.3 adds `colorspace_settings.interop_id` for role identity across OCIO configs. |
| glTF export | `export_image_add_webp`, `export_image_webp_fallback` | 5.3: `export_image_add_compressed_images`, `export_compressed_images_type` (`WEBP` / `KTX2`), `export_compressed_images_fallback`. |
| Sky | `sun_disc` only visible | 5.3: sun disc also lights the scene; set `sun_disc=False` when a Sun lamp supplies the sun. |

When something is missing: `dir(obj)`, `T.bl_rna.properties.keys()`, `T.bl_rna.functions.keys()`, or `op.get_rna_type().properties` show the truth faster than docs.

## 2. Data-API patterns

- Prefer data APIs over operators. Create meshes with `bpy.data.meshes.new()` + `from_pydata()`; use `bmesh` for edits; call `me.validate(); me.update()`.
- In Edit Mode use `bm = bmesh.from_edit_mesh(me)` … `bmesh.update_edit_mesh(me)` and do not free it.
- Bulk reads/writes: `foreach_get` / `foreach_set` with NumPy; `mesh.attributes.new(name, type, domain)` for float/int/bool/color attributes; `mesh.color_attributes.active_color = col`.
- Operators: check `poll()`, context and `{'FINISHED'}`; use `bpy.context.temp_override(...)` for headless context. Reacquire references after evaluation or ID removal.
- Evaluated mesh: `dg = bpy.context.evaluated_depsgraph_get(); eo = ob.evaluated_get(dg); tmp = eo.to_mesh(); ...; eo.to_mesh_clear()`. `bpy.data.meshes.new_from_object(eo)` makes a persistent copy.
- Apply transforms without selection juggling: `loc, rot, sca = ob.matrix_basis.decompose(); ob.data.transform(Matrix.LocRotScale(None, rot, sca)); ob.matrix_basis = Matrix.Translation(loc)`. Copy multi-user mesh data first (`ob.data = ob.data.copy()`).
- Checkpoint: `bpy.ops.wm.save_as_mainfile(filepath=absolute_path, copy=True)`; do not reset a user's live scene to get a clean context.
- Append/link: `bpy.data.libraries.load(src, link=False)`; `data_from` / `data_to` lists are only guaranteed inside the `with` block. For append, snapshot `before = set(bpy.data.objects.keys())` and diff after; assert the imported list is non-empty. `bpy.ops.wm.append` directory must point to `<file.blend>/Object`.
- Render still headless: set `scene.render.engine`, resolution, `image_settings.media_type = "IMAGE"`, `file_format = "PNG"`, camera, `scene.render.filepath`, then `bpy.ops.render.render(write_still=True)`.

## 3. QA profiles and defect triage

Inspect one coherent asset at a time; include parts whose contacts matter; exclude unused high-poly sources, cages, cutters and alternate LODs.

| Profile | Interpretation |
| --- | --- |
| `game` | Evaluated topology and geometric contact, source UVs, weights, scale and materials. Open boundaries can be intentional. |
| `render` | Visual problems and missing materials; tolerates some topology an engine/printer cannot use. |
| `print` | Closed, consistent shells with no open boundaries, wire edges or degenerate faces; check wall thickness/clearances separately. |
| `roblox` | Per-mesh budget, closed topology, one in-range UV set, no n-gons, influence limits. |

- `ok` means execution; `pass` means acceptance. With `--require-pass`, a completed but rejected check exits 3. Read `errors`, `warnings`, `skipped` and per-object counts.
- Review shots: `random` for part boundaries, `wire` for topology, `solid` for silhouette, `material` for image placement. Workbench previews do not evaluate the full shader; check final lighting in a real render.
- Defect triage: `zfighting` (same-facing overlapping planes), `back_to_back` (may be valid contact), `floating`/`enclosed` (check intended attachment/parent/gap), `inside_out_islands`/`inconsistent_normals_edges` (winding/internal walls), boundary/non-manifold/wire edges (intentional open sheet vs hole), duplicate vertices/loose/zero-area (preserve authored seams/split normals/morphs), unapplied/negative scale (check parent/armature transforms), zero-area/missing/overlapping UVs, empty material slot/missing image, unweighted vertices/excessive influences.
- Coverage: geometry checks use evaluated meshes unless `--no-modifiers`; UV/material/vertex-group diagnostics use source data. UV overlap estimate is coarse per-mesh; proximity tests sample triangles/islands. Above `--max-tris` (300k default) overlap/detachment checks are skipped. Report concrete defects by object, measured size or triangle count, supported exceptions and residual uncertainty. Rerun on the **saved** result.

## 4. Export re-import verification

Verify the delivered file independently of the source scene. A rest-pose check can conceal swapped weights; include a bent joint and an active facial expression.

- Compare known specification: `--dimensions X Y Z --tolerance 0.01 --max-tris N --max-materials M --require uv materials --names ...`.
- Compare same asset before/after: `--source-objects Body Shirt --frame 1 --require uv skin morphs animation`; for motion `--frames 1-25 --track-vertices --position-tol 0.0001`.
- `--frames` replaces `--frame`; counts/dimensions refer to the first sample. Check `fps`, `clips`, `clip_ranges`, `morph_names` before blaming skinning.
- Default per-frame comparison compares world positions both directions; largest nearest-vertex distance must stay within tolerance. `--track-vertices` keeps pairing from the first frame; start at matching rest poses; each imported vertex must have exactly one source vertex within tolerance and every source vertex represented. Coincident source vertices need the per-frame check.
- Read `positions.worst_frame`, `max_error_m` and first failures. Only sampled deformations are tested; exercise each relevant joint/morph. For long clips start with `1-240:10`.
- `--require uv materials` checks layer and face assignment presence; `uv01` checks active UV set finite within 0–1 and no collapsed UV triangles; `textures` requires an imported file image. None prove the right image is wired to the right channel.
- `skin` needs an armature and nonzero deform weight; `morphs` needs a non-Basis key; `animation` needs a keyed action. Check influence limits, weight normalization, morph response and root motion in the target application.
- Symptom triage: all axes 100× → compare unit scale/exporter metadata/importer settings; X/Y swap → forward/up conversion; extra/missing geometry → source list, children, hidden LODs, collection visibility, modifiers, instances; rest pose passes but motion drifts → clip selection, fps, key offsets, root transforms, deform weights at worst frame; missing skin/morph → deform groups, Armature modifier, shape keys discarded by modifier apply; Blender re-import correct but engine wrong → reproduce in target importer and check version/compression/material conventions/retargeting.
- Report the checked file, counts, tolerance, actual dimensions, failed requirements and which importer was used. When only Blender was tested, leave engine acceptance open.

## 5. Game optimization budgets

Identify the limiting resource before modifying topology: fill rate, material switches or texture memory can dominate a low-triangle mesh. Capture target platform, viewing distance and expected visible copies.

| Preset | Prop triangles | Character triangles | Materials | Texture edge |
| --- | ---: | ---: | ---: | ---: |
| mobile | 3,000 | 15,000 | 2 | 1024 |
| web | 10,000 | 30,000 | 2 | 2048 |
| vr | 10,000 | 40,000 | 3 | 2048 |
| console | 30,000 | 80,000 | 4 | 4096 |
| pc | 50,000 | 150,000 | 6 | 4096 |

- These are planning defaults; use the project budget when available.
- RGBA8 + mipmaps ≈ 5.3 MiB at 1024², 21.3 MiB at 2048², 85.3 MiB at 4096². Measure target compression.
- Keep silhouette loops and dissolve redundant interior edges before aggressive decimation; bake small relief to normals. A GPU vertex is a unique position/normal/UV/attribute combination; inspect post-export vertex counts for splits.
- Merge nearby static pieces when they share materials and visibility; keep independently culled areas separate. Compare draw calls after instancing repeats and consolidating materials through trim sheets/atlases.
- Separate collision from visible geometry; use primitives/simple convex hulls for moving objects; keep project collision naming (`UCX_<Mesh>_00`, `-colonly`).
- For animation, compare deform-bone and influence counts with the platform contract; normalize after pruning; bake constraints for the target; re-import with export verification.

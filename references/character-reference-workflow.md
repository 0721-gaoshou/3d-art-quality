# Character Reference-Sheet Workflow

Optional deep dive for `SKILL.md`. Read this when building a character from turnaround/detail sheets, or when a procedural face looks comical.

Distilled from `grapeot/gpt_3d_skill` (no license file found; ideas only, no text/code copied) and `arjun988/blender-skills` (MIT).

> Render steps in this file (orthographic panels, repaint source renders, multi-angle render reviews) run only when the human explicitly asks for renders or when a render is the requested input for a repainted texture. The default modeling loop stays render-free.

## 1. Measure the sheet before modeling

- Find the sheet scale from two landmarks: top of head/headwear and ground line. Mask out titles, labels and borders first; a naive bounding-box scan picks them up and mis-scales every later comparison.
- When renders are requested, render orthographic panels at the sheet's own scale so a render and its reference crop overlay pixel for pixel; otherwise compare measured rows/ratios numerically.
- Measure width per image row and list separate horizontal runs (torso, arms, legs) per row. Fit arm abduction, forearm angle, wrist position, stance width, crotch height, torso depth and head height numerically before detail work.
- Record visible features vs inferred features (soles, palms, back of cap, hidden pockets) in a source manifest. The sheet is the authority for identity, proportions, colours and garment structure.

## 2. Split by part, share one yardstick

- Refactor the generator into part modules first: head, upper body, arms/hands, lower body, plus an assembler with a `--parts` switch.
- Prove the refactor is a no-op with a pixel-diff of the same renders (when renders are requested) or identical numeric measurements/checksums.
- Give each part owner the same brief: sheets, review tooling, house style, unique name prefixes, minimum iteration count, and multi-angle checks every iteration.
- Each owner reports cross-part requests instead of editing another owner's files. The integrator relays contracts (for example, neck radius inside the collar) and fixes seams between owners.

## 3. Faces: base mesh, then projected repaint

Do not build a believable face from a deformed sphere with features painted on a planar projection. Start from a licensed base head (for example Blender Studio Human Base Meshes, CC0) and reshape it deterministically:

- Remap feature heights (eyes, nose base, lip seam, chin) to the sheet.
- Scale the eye region for the style; widen or square the jaw to match the sheet.
- Replace face normals with those of a heavily smoothed copy so shading forms clean large shapes.
- Thin inner-face outlines with a vertex-weight group.

For painted faces:

1. Render the head alone, flat-lit from the camera, through an orthographic front frame.
2. Ask an image model to repaint that render as the sheet's character in the sheet's style. Require identical framing and feature positions, no outline, no headwear, even frontal light. Generate several variants.
3. Overlay each variant on the input; measure pupil centroids and the smile row per column. In the exercised run, pupils agreed within about 1.5 mm and the smile sat about 3 mm high at its centre.
4. Correct only with a small, smooth local warp (for example a vertical shift at the mouth). Refill the silhouette rim from interior skin.
5. Project through the same frame into the face texture. Blend by surface orientation so sides, ears and scalp keep procedural painting.
6. Lower toon contrast and widen the terminator on the face material; the painting already carries soft shading.

## 4. Multi-angle review

- When the human asks for render reviews, check the face, hair and headwear close up from front, the sheet's 3/4, full side, below and behind after every head change; otherwise verify bounds/landmarks numerically.
- Check the silhouette in front view and strand grouping in side view; side tufts that flare horizontally read as wings, many thin strands read as dreadlocks, short tufts tucked under a cap read as a bowl.
- A flat brim seen at eye level vanishes; give it downward curvature across its width.
- Disable cast shadows for a clean toon read; tuck torso tops inside the neck to avoid an outline ring at the collar.
- Print evaluated bounds of every object; a stray vertex from a boolean/path can show as a bar across the turnaround.

## 5. Export within budget

- Export from a copy; keep the master untouched.
- Lower subdivision on meshes above a face budget; write textures as JPEG; keep the GLB within the sharing budget.
- Verify the GLB has no external buffers/images; all colour comes from base colour/base texture that survives export.
- If delivering an offline HTML viewer, test `file://` and match the viewer's shading to the renders (no tinted shadows; soft ramp on painted faces).

## 6. Provenance manifest

Record:

- Sheets and their source/rights.
- Base meshes with licence and source URL.
- Generated textures with prompt, inputs, chosen variant and rejected variants.
- Visible vs inferred features.
- Review note: closed gaps, rejected approaches, remaining differences.

## 7. Rigging evidence tiers

When the character is rigged/animated, report evidence separately rather than one pass/fail claim:

1. Documentation/integrity checks.
2. Rig data, inverse-bind recovery, topology and posed-vertex checks.
3. Synthetic landmark replay for mapping/confidence/temporal edge cases.
4. Mock permission/capture tests for cancellation and cleanup.
5. Real detector empty-frame smoke tests.
6. A provenance-checked positive fixture through the real detector, controller, mapper and reloaded mesh, with actual vertex displacement.
7. Authorized live-person and named-device tests for tracking/latency/performance.
8. User approval of motion style and reference fidelity.

An empty smoke test plus mapper unit tests leaves an interface gap; a positive static fixture closes more of it but does not certify live motion, occlusion recovery, phones, physical latency or taste. State exactly which cases ran.

## 8. Motion model before bone count

- Establish intended visible articulation before adding joints. A stylized flipper may be one shoulder-driven appendage, not a two-link human arm.
- Helper bones are acceptable only when they preserve intended visible behavior. If the user rejects bent tubes or fists in favor of a whole shoulder-driven flap, reduce unwanted articulation instead of adding more joints.
- For continuous skin, verify the actual index graph and attachment area; a single object name or merged buffer does not prove connectivity. Eyes, rigid accessories and deliberately modular joints may remain separate.
- Validate weights: finite, nonnegative, normalized, valid indices, influence count supported by the runtime (max 4 for glTF/Unity/Unreal). No unweighted vertices.
- Test multi-angle and intermediate poses for detachment, severe pinching, volume loss, candy-wrapper twisting, and clothing/hair/fur intersections.

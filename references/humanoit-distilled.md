# Distilled from Humanoit (azakhary/humanoit)

Reference project: `references/humanoit/` — fetched on first run with
`node scripts/fetch-references.mjs humanoit` (the complete upstream repository at commit `9590657`,
Humanoit 1.7.0, 2026-12-30: `src/`, `public/`, `docs/`, 12 character skills, MCP server, tests, scripts,
services, companion, root project files, README, LICENSE, LICENSES.md). The fetched `public/` binaries and
artwork and the ~83 MB of publisher-terms character data installed by `npm run setup:local` stay local and
are not redistributed by the skill — see `references/humanoit/INDEX.md` and `LICENSES.md`. This file extracts
what is transferable to any character pipeline (Blender, Three.js, Unity, Unreal, Godot) and records when to
reach for the tool itself.

## 1. What it is and when to use it

- An open-source browser character editor (Three.js): MetaHuman-Creator-like body/face controls, Ornatrix-like
  strand hair grooming (strand solve, comb/sculpt/part/cut brushes, root line, motion shake test), Marvelous-Designer-like
  pattern garments with cloth simulation, pose/animation library, and a local MCP server for assistants.
- Reach for it when a task needs a **rigged, clothed, haired humanoid exported as GLB/VRM** without sculpting from
  scratch — it is a third professional-asset source next to VRoid and Quaternius in "Characters and creatures".
  It is a tool, not a library: its output is a character, its docs are the craft.
- Exports (README): editable `.humanoit` project; rigged GLB in the current pose; animation-rig GLB (neutral pose +
  selected clips); surface OBJ; measurements CSV; viewport PNG; character sheet PNG (front, ¾, left, back at one scale);
  VRM avatar (52 humanoid bones, 51 facial shapes); game-ready GLB + material-maps ZIP; uncompressed MetaHuman `.mhpkg` import.
- Run it outside this skill: Node 22.12+, desktop Chrome/Edge → `npm ci`, `npm run setup:local`, `npm run dev`,
  open `http://localhost:5848`. First use downloads ~83 MB of character data; native cloth/photo-hair solving needs
  Companion, the browser preview does not. Keep projects, references and exports private (never inside a checkout
  or this skill). MCP control: `references/humanoit/mcp/SKILL.md`, `docs/browser-and-mcp.md`.

## 2. License boundary

- MIT covers original code, documentation and three Soft Porcelain v1 maps only. Models, data, artwork, media and
  third-party material are excluded. MetaHuman imports fall under Epic terms; VRM export permissions are author-only,
  noncommercial, no redistribution; SAFE-Hair is noncommercial research; AnyHair/GroomLab are Apache-2.0; stocking and
  textile packages are pending review and not redistributable.
- Practical rule: embed and reuse the MIT **docs/skills** (done here); never copy character packages, exports, textures
  or thumbnails into this skill, a project repo, or a deliverable as if they were ours.

## 3. Likeness and comparison discipline (transferable to any character)

- **Define the acceptance test first**: a still, an editable identity, a posed project, a moving rig and a library item
  each have a different pass bar. Record origin, preset and revision; preserve a recoverable copy before editing.
- **Give each reference a job** — shape, pose, gaze, pigment or motion — and say what must stay. Occlusion is missing
  evidence; a mirrored crop or a second crop of the same image adds no depth. Check viewer-left vs subject-left.
- **Reproduce the complaint on the assembled character first**, as a location plus a visible difference: "viewer left,
  two hard steps between chin and throat where the original has a soft transition." If two areas could fit, inspect both.
- **Match lens, projection, framing, lighting and pose**, align on several independent anchors outside the defect, keep
  the unedited view and reserve a revealing withheld view. With a single reference, label other angles *plausibility
  checks*, not evidence.
- **The likeness test**: could a viewer pick the original from a lineup by the same few distinctive details? A
  convincing stranger, a small residual, a successful load and a flattering angle all fall short. Inspect at normal
  scale and on the weakest crop.
- **One repeatable comparison**: pause motion, settle the camera, compare camera keys (dimensions + rounded matrices)
  before pixels; toggle one suspect layer with geometry fixed → another angle with light fixed → light alone. A miss
  shared by distant features suggests camera/scale/pose; a miss in one moving joint suggests articulation; a line that
  moves with the lighting can still be bad normals.
- **Probe one control on a copy**, restore the whole checkpoint between probes (writing a slider back can leave a pin,
  detail layer or sculpt active). Stop when an edit is below repeatability or a protected neighbour regresses.
- **Finish in the requested environment**: restore the real groom, outfit, pose, light and renderer; inspect both sides,
  the withheld view, silhouettes and interior relief; for animation inspect between keys and the decoded loop. A viewport
  effect may disappear in export; a library entry may omit scene settings. Report the strongest remaining miss honestly
  (`Rework` / `Unverified` / `Pass`).

## 4. Hair: silhouette first, then locks, then finish

- **Thumbnail test**: would the cut be recognizable from its flat silhouette with no highlights or strands? For
  likeness, fix overall size, length, volume and distribution before individual locks or finish. A colour-only request
  preserves the shape. Use the hair silhouette mask (white-on-black, no lighting, no thickness) to compare mass.
- **Two views before polish**: align a front and a profile photo overlay independently on fixed facial landmarks (two
  widely separated points, verify a third). Compare the whole cut at 50% opacity with tips and shoulders visible;
  align to the character — never resize the hair to make the overlay agree. If distant body landmarks drift, fix camera/pose.
- **Measure**: front width at temples, ears, jaw and shoulders; top height above the brow; widest point; where waves
  split; where bulk and longest wisps end against collar/chest; profile forehead clearance, back projection, nape,
  path over the shoulder; negative space between locks; left and right separately.
- **Correct mass in order**: front box (width + crown lift + extension) → profile back depth and forehead clearance →
  lower width / extend ends / ends forward for shoulder fall → crest spacing and centre lift last. Sliders preview on
  drag and return to zero after applying a relative correction.
- **Shape in layers**: trace outer slopes, crest positions and dips, the interior sweep from the part through the first
  bend, where the forehead opens and where shadow falls. Select by named lock groups by role (high crown, part, centre
  fringe, left/right sweeps, temples, ear tuck, nape, waves). Reserve "through layers" for a known supporting group.
- **Common misses**: two domes with a deep notch → lift the supporting crown separately, short part strokes near the
  division; bangs look pasted on → trace from the root, stagger the first turns in height/width/depth, interleave
  transition locks; straight bridge, kink or clump → shape along one path, soften bends, small gather changes, keep the
  root attached; ear gap or waves merging over a shoulder → separate supporting layer/sweep/forelock, vary depth and
  where each wave turns; sparse bangs or blunt ends → vary local thickness or stagger tips before global tip fullness.
- **Separate colour, shadow and direction**: match base colour, root colour, root length and root blend under fixed
  light; trace the root line where the dark colour is half-way through its transition; hairline softness fixes a hard
  row of visible starts; self-shadow darkens between layers; tip fullness keeps thickness down the lock. A stripe that
  changes with light = self-shadow/highlight/skin beneath; one that changes with angle = overlapping layers/strand order.
- **Motion**: shake test; if short strands slip across the face, balance pins (support near the head, ends free).
  Recheck shoulders in profile after changing length or clothing; shape/cut/pin changes may need a new hair bake.
- **Facial hair representations** (export per destination): Strands (skinned ribbons + root/shaft maps), Hybrid
  (selected 3D strands over baked skin), Bake onto skin (lashes stay geometry), Strands + maps, None. Guide curves
  exported as Alembic keep `groom_guide`, `groom_id`, root UV, widths, colours and guide↔follower correspondence —
  static data, not a simulation replacement; keep the source and correspondence if an importer drops custom attributes.

## 5. Face, body, hands, feet, garments

- **Face**: shape in three views; fix small contour errors across many vertices with dense skin offsets painted through
  a soft mask (or a displacement field) rather than more global sliders. Fit geometry and scan relief together — compare
  the same wearer with and without the normal map under fixed lights. Closed lips from a 3D mouth patch: match front
  contour, side silhouette and curvature together, verify on the full face. Check profile, underside and partial
  expressions early. For a dent, diagonal highlight, uneven cheek or stepped chin/neck shadow, isolate the caster, the
  material and the surface first — it is often lighting, hair shadow or attachment, not geometry.
- **Body**: inspect front, profile and rear oblique together; separate pose error from identity error; proportions
  before detail; a mirrored second crop is not a second view.
- **Garments**: read measurements from the evaluated model (e.g. waist/hip tapes = circumference in cm plus ordered
  surface sample points on the shaped body), supply only what the character can provide, and report unsupported pieces
  explicitly. A garment may carry its own skin weights (per-vertex joint indices + weights, fixed influence slots,
  normalised on import) and refit across a body with the same skeleton — check narrow skirts below the hips and wide
  poses, because a posed garment follows joints and nothing collides it with the body. Stored maps: base colour (sRGB),
  normal, and a linear ORM (occlusion R, roughness G, no metalness), 1–4096 px, up to 4 maps per garment. Pattern-first
  design → sew panels → simulate drape → settle → judge fit and contact, not the interim preview.
- **Hands and feet**: compare individual finger bends, neutral sections and end views; toes, arch, standing balance,
  heel and partial load; check the sole and the contact, not only the silhouette.

## 6. Export to game engines: what survives and what the engine rebuilds

From `docs/game-engines.md` (GLB carries standard glTF materials; live effects need a shader):

| Part | Channels | Engine setup | Left behind |
| --- | --- | --- | --- |
| Eyes | sRGB opaque base colour; iris relief in normal; shared corneal map R = transmission, G = thickness | Clearcoat/IOR/transmission from glTF extensions, else add a smooth clear coat over base colour + normal | Tear line along the lower lid, view-dependent refraction |
| Skin | sRGB base colour; linear normal + metallic-roughness (roughness G, metallic B) | Subsurface profile; use the **Material maps** ZIP for a clean base colour | Live skin scattering |
| Hair cards | Mostly neutral strand pattern, coverage in alpha; `COLOR_0` pigment; linear anisotropy map (direction R/G, strength B) | Multiply base colour × `COLOR_0`; render both sides | Editor strand lighting |
| Hair volume | Soft streaks; `COLOR_0` pigment | Multiply base colour × `COLOR_0`; keep beneath the cards | Editor strand lighting |

- GLB base colour already includes some local shading; the ZIP `BaseColor` does not.
- **Godot**: `COLOR_0` imports but is switched off (hair/brows/lashes/mouth come out white) — use an import script to set
  `vertex_color_use_as_albedo = true`; pick "Godot Humanoid" bone names.
- **Unreal**: BaseColor sRGB, every other map linear per `materials.json`; flip normal green (OpenGL → DirectX);
  connect occlusion to AO, never multiply it into base colour; shading model Subsurface Profile.
- **Masked hair**: start at opacity cutoff 0.24 for cards, 0.47 for volume; if the hairline clumps, try dithered opacity
  with TAA or alpha-to-coverage with MSAA.
- **Geometry-only export** (`textures: none`): mesh, UVs, rig, shape keys and clips; material slots keep name, tint and
  finish; no images, vertex colours or tangents. Lash/hair cards and soft hairlines are omitted by default; options are
  hair **closed shell** (smooth closed surface following the head joint, no flyaways/motion), **strands** (opaque
  double-sided ribbons, large files) or none; brows/lashes **solid** or **omit**.
- **VRM**: T-pose with 52 humanoid bones and 51 facial shapes plus blink/gaze/vowel/emotion controls; prefer VRM 1.0
  unless the viewer needs 0.0; permissions are author-only, noncommercial, no redistribution.
- **MetaHuman import**: uncompressed `.mhpkg` opens body, face and clothing as a new project; Epic terms apply to the
  geometry, rig and textures.

## 7. Backgrounds and HDRI for character shots (transferable lighting math)

From `docs/scene-backgrounds.md`:

- Separate the **visible backdrop** from the **environment light**. Environment gain is
  `gain = (brightness / 100) × (environment light / 200)` on a 0–300 % scale where 100 % is half the map's original
  gain; a grounded contact shadow defaults to ~25 %.
- Choose **lighting resolution** (1K–8K equirect) independently of the visible backdrop; downsample in linear HDR with
  solid-angle weights so small bright sources survive instead of point-sampling display colours. Reflections use a
  GGX-filtered copy (cached); a decoded 16K RGBA16F panorama is ~1 GiB before GPU copies — 4K is plenty for most shots.
- Infinite skybox vs grounded HDRI (finite dome + flat ground) for pan/dolly parallax; a single panorama has no real
  geometry or depth and cannot occlude the character or reproduce furniture.
- Calibrate capture height, dome radius, yaw/pitch/roll; placement X/Y/Z moves the photographic registration without
  moving the rig; save the calibration and FOV inside the Radiance HDR header for reuse.

## 8. How this maps into this skill

- `SKILL.md` → **Characters and creatures**: Humanoit as a tool/asset source; likeness test; hair silhouette-first;
  comparison discipline; engine export notes.
- Existing `references/character-reference-workflow.md` stays the reference-sheet/repaint path; Humanoit adds the
  editable-editor path and the export-to-engine material table.
- Existing `references/edinburgh-distilled.md` / `treegen-distilled.md` cover scene and vegetation; this file covers
  characters only.

## 9. Where to look in the fetched copy

| Question | File |
| --- | --- |
| How to run it, exports, local setup | `references/humanoit/README.md`, `docs/local-setup.md`, `docs/companion.md` |
| Likeness comparison method | `skills/humanoit-fitting/SKILL.md` (+ `references/first-pass.md`, `measure.md`) |
| Hair workflow in depth | `docs/hair.md`, `skills/humanoit-hair/SKILL.md` (+ `author`, `beard`, `photo`, `workflow`) |
| Face fidelity, grooming, motion | `docs/face-fidelity.md`, `skills/humanoit-face/SKILL.md` (+ `references/style.md`) |
| Clothing, materials, fit | `skills/humanoit-clothing/SKILL.md` (+ `materials`, `packages`, `room-cut`), `docs/garment-fit.md` |
| Engine materials, VRM, Godot/Unreal | `docs/game-engines.md` |
| Backgrounds and HDRI calibration | `docs/scene-backgrounds.md` |
| MetaHuman import | `docs/metahuman-import.md` |
| Assistant/MCP control | `references/humanoit/mcp/SKILL.md`, `docs/browser-and-mcp.md` |
| License breakdown | `references/humanoit/LICENSES.md` |

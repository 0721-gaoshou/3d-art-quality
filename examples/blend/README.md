# Blender Example Files

This folder holds small, reusable `.blend` studies for the `3d-art-quality` skill. It is intentionally a folder rather than a single file so the skill can keep multiple Blender projects side by side.

## Files

| File | Purpose | Contents |
| --- | --- | --- |
| `whitebox-template.blend` | Starting point for a new blockout | `COL_Reference` (1.8 m human scale), `COL_Blockout` (10 m ground + mass), empty `COL_Geo` / `COL_Collision` / `COL_Instances`, camera, sun, `README` text block |
| `assembly-study.blend` | Small assembly example | Table top + four bmesh legs + stretcher, `COL_Geo` / `COL_Reference` / `COL_Collision`, `ConnectionMap` text block, clean transforms |

Both files use metres, Z-up, origin at ground center, and have no external textures.

## Adding another study

- One `.blend` per study; name it for the question it answers (`roof_tile_study.blend`, `clay_face_study.blend`), not `test`, `temp`, `final` or a date.
- Keep it small and self-contained: pack textures, no linked libraries, no external absolute paths.
- Put the study's goal and what to inspect in a Blender text block named `README` or `Notes`.
- Update the table above when adding a file.
- Do not copy a project's canonical master `.blend` here; keep masters in the project's `ArtSource/` and only add generic studies/templates to this folder.
- Never overwrite an existing study; add a new descriptive file instead.

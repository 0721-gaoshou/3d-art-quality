# Lighting, Lookdev and Material Verification

Optional deep dive for `SKILL.md`. Read this when a render looks flat/overexposed, when comparing materials, or before a presentation render.

> Rendering is opt-in: this whole file applies only to a render pass the human explicitly asked for. The default modeling loop is render-free (no renders, no screenshots).

Distilled from `EL4CTEO/blender-skills` (MIT) and `capybala18/capybala-bpy-skill` (MIT).

## 1. Studio / presentation lighting

- For a pure subject or presentation card, start with a neutral gray World background (no Sky/HDRI) + three-point AREA lights with deliberately different color temperatures: warm key, neutral fill, cool rim. Use AgX view transform. A dark gray low-reflection floor prevents the subject from floating in a void.
- For an outdoor narrative scene, use a Sun + sky/HDRI with the sun on the same side as the camera; a backlit subject goes black. Keep sun elevation ≥ 15° unless the brief is explicitly night.
- Do not use World volume in daytime scenes. If the sky occupies more than ~50% of the frame, reduce sky strength by about 30% from the subject-dominant recipe.
- Night: practical lights (lanterns, signs, windows) are the focal point; add low-energy cool fill lights around the whole visible scene so the rest does not collapse to black. Check mean and median (p50) together; a few bright practicals can raise the mean while most of the frame is black.
- Light energy is relative to subject scale. Do not copy absolute wattage from a small product to a building; scale by the subject's bounding box. Use a quick low-resolution calibration render before the full render.
- Emitter size controls highlight shape and shadow softness: larger area light closer to the subject gives a broader reflection. For polished metal/glass, use large reflection panels and dark cards; inspect black edges and clipped strips. For interiors, start from openings and practical light positions; add bounce deliberately. For characters, use a broad key, gentle fill, hair separation and an eye catchlight.
- HDRI rotation: use a Mapping node before the Environment Texture; check the World Surface link. Light linking: inspect `light_linking.receiver_collection` and `blocker_collection`.

### Exposure targets (calibration guide)

| Scene | Mean luma target | Notes |
| --- | --- | --- |
| Studio / pure subject | 100–170 | Dark gray floor, controlled three-point light, subject stands out |
| Outdoor golden hour | 95–175 | Sun same side as camera |
| Night | 15–70 | Dark pixels ≤ ~55%; practical lights are the focus |
| Clipping (≥250) | ≤ 0.5–1.5% area | Avoid blown highlights |
| Mean vs median (p50) gap | ≤ ~18 | Larger gap suggests a few hot spots dominating the mean |

These are starting bands, not universal laws; calibrate to the brief and report actual values.

## 2. Material verification

- Inspect under neutral light and a grazing highlight. Rotate the light across embossed detail to catch an inverted normal channel. Check the rendered result at actual size for sparkles, stretched grain at seams and lost lettering.
- Compare a smooth patch with the textured one under the same grazing light. Start from a physical feature size: if a 100 mm patch spans 500 pixels, a 0.4 mm grain is only two pixels wide; finer bumps can turn into noise or disappear under denoising.
- Separate broad roughness variation from fine relief; keep high contrast out of the color channel unless it is visible in the real finish.
- Decide where handling, contact or weather changes the finish; preserve clean areas between worn edges. On painted metal, keep paint dielectric and expose metal only in the chips.
- Test transparency over light and dark backgrounds. Check exported alpha mode/cutoff in the target; dithering alone does not establish a particular engine cutoff.
- ORM/ARM: Non-Color; R=AO, G=Roughness, B=Metallic. Principled has no direct AO input; avoid multiplying AO into an albedo that will receive physical lighting. If a file is used both as color and data, use independent image IDs.
- Glass/liquids: Transmission Weight + IOR; closed mesh for volume. Coat Weight/Coat Roughness for a distinct top layer; Sheen for fibers; Subsurface Scale depends on object scale. For a thin glass cover over detail, lower Specular IOR Level (~0.15–0.25) so Fresnel reflection does not wash out the interior.
- Displacement: source-specific midlevel and scale; `both` needs adequate tessellation in Cycles; check the silhouette changes as intended. Bump-only changes shading.
- Alpha: `DITHERED` / `BLENDED` viewport modes; inspect exported alpha mode and cutoff in the target.
- For glTF use expected metallic-roughness channels; Unity often expects smoothness in alpha; Roblox SurfaceAppearance uses separate maps. Procedural math or a shader-side green flip may need baking to portable image data. Reopen the result and check textures on the mesh, including seams and mip levels.

## 3. Camera and review

- Set final aspect ratio and pixel aspect before fitting the camera. Include intended product pieces; omit floor, construction meshes and backdrop from framing checks.
- For a neutral product shot start around 50–85 mm; a longer lens with greater distance flattens perspective for the same crop; a short lens close to the subject exaggerates the nearest edge. Adjust using the silhouette.
- Set focus on the important surface; compare sharp vs depth-of-field around branding, transparent edges and small fasteners. Confirm scene scale first.
- Inspect the final view at thumbnail size, then check the most important small feature at 100%. If lettering disappears under glare, change the reflected panel angle before increasing contrast. If a glossy part reads as a solid black hole, give it something bright to reflect and check for intersecting surfaces.
- Keep display transform consistent across variants; add a neutral gray and reflective reference when comparing material response; review dark and bright environments for assets that must work in both.
- For a turntable, the full turn completes at N+1; render 1..N for a loop without the duplicate endpoint. For a rotating object under fixed lighting, use a separate turntable parent and keep lights/camera independent.

## 4. Stylized / NPR notes

- Pick the target: portable toon bands (`key` in Cycles/EEVEE), cast shadows and multiple lights driving bands (`scene` in EEVEE), or illustration (camera + Line Art).
- Start with restrained cool shadow tint; keep dark regions distinguishable. Use a hard specular highlight for glossy details and rim light to separate silhouette; check both on dark and light backgrounds.
- Outer contour: inverted hull; try 0.002–0.006 m on a human-scale mesh with applied scale; use a vertex group to taper. Watch open seams, inside surfaces, doubled geometry and thickness varying with distance.
- Creases/intersections: Grease Pencil Line Art with a scene camera; watch flicker, unintended background contours and absent strokes without a camera.
- Engine outline pass: store `NPR_OutlineNormal` as corner colors (requires UVs); decode tangent-space direction with `TBN × (2c − 1)` and normalize; watch missing attribute, changed tangents, hard splits and color conversion.
- For noisy face bands, test custom normals transferred from a smooth proxy on a masked copy; inspect eyelids, lips and neck while turning the head.
- Verify front, three-quarter and a motion sample at output size; check highlights, outline breaks, unintended inner lines and silhouette contrast. For games, preserve base textures and record band thresholds, shadow colors, Sun direction and outline units; recreate shading in the target renderer.

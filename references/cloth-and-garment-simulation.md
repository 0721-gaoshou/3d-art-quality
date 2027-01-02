# Cloth and Garment Simulation (drapery, skirts, capes, flags)

Optional deep dive for `SKILL.md` (modeling loop → route rules; Characters → Clothing). Read this when a garment or any draped soft surface has to look naturally folded, and before choosing between direct procedural mesh and Blender cloth simulation.

Distilled from the user's working notes (2026-01-02) plus the skill's existing assembly and headless rules. API names are Blender 4.x/5.x; starting bands are not asserted defaults — confirm on the installed build (`[p.identifier for p in mod.settings.bl_rna.properties]`, same for `mod.collision_settings`).

## 1. Route choice: direct mesh or human modeling craft

Human modeling craft is the broader route: for drapery the reproducible core is cloth simulation, followed by human-style frame choice, cleanup, fold touch-ups and sculpting; hand-sculpted folds without simulation belong to the same craft route. The recipe below details the simulation-based craft route.

Both routes end as Python code driving Blender; they differ in what the code does. AI default bias: without an explicit route it writes the simplest mesh that "looks like a skirt" — a scaled cone with a few manual wrinkles — because simulation needs parameter trials, repeated runs, screenshots, clipping checks and freezing. The route card overrides that bias.

| | **A. Direct mesh** | **B. Cloth simulation** |
| --- | --- | --- |
| Code | rings of vertices (`for` loops), radius profile, seam connect, wave folds, modifiers | temp collider + Cloth + pin + collision + step frames + freeze + clean + refine |
| Cost | low, deterministic, repeatable | higher, parameter trials, slower |
| Strength | stable, fast, exact poly budget, batch-friendly | gravity/collision-legitimate drape and folds; no hand-invented fold physics |
| Weakness | folds easily fake; smooth-cone look; complex hems hard; folds are invented, not force-driven | can fall wrong, slide, clip, clump; result varies by parameters/version; needs checks |
| Use for | low-poly, cartoon, simple hem, far/background, batch generation, dynamic/rigged characters | near/hero shot, mid-high detail, realistic/semi-real, long skirt, complex natural folds |
| Avoid for | hero close-ups needing convincing drape | puffy/tutu (has its own support), tight skirt (does not drape loose), huge batches, static garment on an animated character without a plan |

Other notes:

- **Stand-alone skirt vs on-character**: on a character, collide against the body/legs (simplified collision bodies), not just a cone; decide whether the final garment is static or deforming with a rig.
- **Design variants**: thin long cloth → natural drape; heavy cloth → fewer, broader folds (higher bending stiffness); structured/puffy → consider direct modelling; tight → usually direct modelling or body-follow mesh.
- **A/B candidate rule**: when both routes are plausible and cheap, build the simple direct version and the cloth version, compare solid/wireframe views from the same camera, fold count and triangle budget, then keep one and record why. Do not ship two half-finished versions.
- "Physics-legitimate" ≠ "good-looking for the character". Simulation gives a plausible base (gravity, collision, cloth stiffness); it still needs frame choice, cleanup and fold touch-ups. It is a start, never the finished product.

## 2. Recipe (route B) — human craft translated to bpy

1. **Temp collider (`Cone_Collider`)**
   - Closed cone (`primitive_cone_add(vertices=64, radius1=hem_r, radius2=waist_r, depth=length, end_fill_type='NGON')`), Z-up along the skirt axis, positioned so the top is near the waist and the base near the target hem.
   - Apply scale/rotation (data-level transform or apply operator); an unapplied scale makes collision distances and thickness meaningless.
   - Add `COLLISION` modifier and make sure it is on (`collider.mod.collision_settings.use_collision = True` — confirm the attribute path with `mod.collision_settings.bl_rna.properties.keys()` on the running build). It is a **temporary** tool — delete before delivery.
   - Collider profile decides the base silhouette: wider base = fuller A-line with softer folds; narrower/taller = more slack, more folds (enable self-collision sooner).
2. **Cloth pattern — annulus with a real hole**
   - A disk with no hole is wrong: the waist must be an open ring. Build a flat ring in XY at waist height: inner radius = waist radius, radial width = skirt slant length (add slight extra if more fullness is wanted), radial segments 48–96, ring loops 10–16 (loop cuts give rows to fold). Segments too few → no folds; too many → slow.
   - Initial state must not intersect the collider (gap ≥ collision distance + a few mm). Vertex normals consistent; one-sided sheet is fine (thickness comes later).
3. **Pin the waist**
   - Select exactly the inner/top ring vertices → vertex group `Pin_Waist`, weight 1.0, nothing else.
   - In cloth settings: `vertex_group_mass = "Pin_Waist"`, `pin_stiffness = 0.8–1.0`.
   - Missing/partial group or wrong name = whole skirt slides off.
4. **Cloth modifier**
   - Add `CLOTH` **after** checking the object has no pending unapplied scale; set point-cache `frame_start/frame_end` to cover settle time (e.g. 1–96 at 24 fps; long/slow cloth needs more).
   - Starting bands, change one axis at a time and record it:

   | Setting | Start band | Raising it does |
   | --- | --- | --- |
   | `quality` | 5–8 trial, 10–12 final | more accurate, slower |
   | `mass` | 0.2–0.4 kg | falls faster, pulls harder on pinned waist |
   | `air_damping` | 0.8–2.0 | slower fall, less fluttering |
   | `time_scale` | 1.0 | keep; >1 faster but less stable |
   | `tension_stiffness` / `compression_stiffness` | 10–20 / 10–20 | less stretch/squash; shape holds, folds shallower |
   | `shear_stiffness` | 2–8 | resists diagonal skew; higher = boxier drape |
   | `bending_stiffness` | 0.1–1.0 | 0.1–0.3 light fabric (many fine folds) · 0.5–1.0 heavy fabric (fewer broad folds) |
   | `tension_damping` / `compression_damping` / `shear_damping` | 1–5 | settles faster, fewer oscillations |
   | `bending_damping` | 0.1–0.5 | kills flutter/wobble |
   | `pin_stiffness` | 0.8–1.0 | waist holds rigidly |
   | cloth self-collision (`mod.collision_settings.use_self_collision`, `distance_min`) | on when folds stack; 0.001–0.003 m | stops folds passing through each other; can jam/clump if too large |
   | collider `distance_min` | 0.002–0.01 m | bigger = larger gap/floating skirt; smaller = pokes through |
   | collider `thickness_outer` / `thickness_inner` | 0.005–0.02 m | contact shell thickness |

5. **Run the simulation**
   - Headless (`blender -b`): step frames sequentially (`for f in range(start, end + 1): scene.frame_set(f)`) — cloth caches evolve per step; do not only jump to the last frame. Keep the garment scene free of unrelated simulations.
   - Read the evaluated mesh per frame: `dg = bpy.context.evaluated_depsgraph_get(); eo = ob.evaluated_get(dg); me = eo.to_mesh()` (or `bpy.data.meshes.new_from_object(eo, preserve_all_data_layers=True, depsgraph=dg)` for a copy).
   - Settle detection: mean vertex movement per frame < ~0.5–1 mm for ~10 consecutive frames. Then inspect several frames around/after settling (folds keep changing; the best frame is chosen by metrics + eye).
6. **Freeze the chosen frame**
   - At the chosen frame, copy the evaluated mesh into a new object (`bpy.data.meshes.new_from_object(...)` or `bpy.ops.object.modifier_apply` on a duplicate) → a plain mesh with no Cloth modifier.
   - Keep the pin vertex group only if it helps later rigging; rename the object `SM_Char_<Name>_Cloth_<Piece>` (or `SM_<Asset>_<Piece>`).
   - Delete the source cloth sheet and the temp collider; remove them from the outliner/collections and orphan data. The deliverable never contains a live Cloth modifier or the collider.
7. **Refine (still no renders)**
   - Weld/merge doubles carefully, recalc normals, fix stray spikes/self-intersections.
   - Touch up bad folds locally (proportional edits / small transforms) only where needed; do not re-invent the whole drape.
   - Add thickness (`SOLIDIFY`) and then subdivision (`SUBSURF`, 1–2 levels) — check poly budget; re-run the clipping check after each modifier that changes the surface.
   - UV unwrap the frozen mesh (cloth does not share the body's UVs); assign cloth material.

## 3. Failure diagnosis (symptom → likely cause → fix)

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Falls far too fast / looks like metal | object scale not applied, wrong scene scale, mass/gravity extreme | apply scale, work in metres, mass 0.2–0.4, gravity ~9.81 |
| Whole cloth slides off the cone | pin group missing / wrong group name / weights not 1.0 / waist radius wider than collider top | rebuild group on top ring, set `vertex_group_mass`, `pin_stiffness` 0.9–1, top of cone ≤ waist radius |
| Pokes through the cone | collider `distance_min` too small, thickness too thin, quality low, initial cloth already inside cone, scale unapplied | raise `distance_min` (0.003–0.01), thickness 0.01–0.02, quality 10, offset initial ring, apply transforms |
| No folds, smooth cone | `bending_stiffness` too high, too few radial/ring segments, cloth too short or no slack, cone base too wide | lower bending toward 0.2, add segments/rings, lengthen drop or narrow the cone base |
| Folds only at the bottom or clumped | low quality, uneven ring spacing, no self-collision, folds jammed | quality up, even loop spacing, self-collision with small `distance_min` |
| Lopsided, spiral, asymmetric | initial ring off-axis, cone off-centre, pin weights uneven, triangles uneven | centre both on Z axis, re-pin whole ring, uniform ring topology |
| Explodes / flies apart | collision distance large relative to cloth resolution/thickness, extreme stiffness/damping, `time_scale` high | restart from start bands, step one parameter, keep `time_scale` 1 |
| Different result on another run/version/machine | solver/caching differences | rerun twice on the same build and compare; record Blender version + full parameter table; freeze the accepted frame into a mesh and treat that mesh as the asset; script regenerates from recorded params |

## 4. Numerical checks (render-free) for route B

Run on the **frozen mesh** (and on the pin group before simulating). Report numbers, not "looks fine":

- **Pin group**: exists; vertex count == initial inner-ring count; all weights == 1.0; no other vertices weighted; after freeze, inner ring Z/radius still matches its start within ~1 mm.
- **Penetration**: count vertices of the frozen cloth inside the closed collider (`closest_point_on_mesh` + inward normal dot, tolerance 1–2 mm; helper in `structure-and-clipping-playbook.md` §6). Target 0; BVH `overlap` pairs are a secondary warning because resting contact can share space. Also check self-intersection estimate if folds stack.
- **Silhouette metrics**: hem mean radius and σ, hem Z span, waist radius, hem/waist ratio vs the design band; hem must stay above floor; bounding box inside the intended frame.
- **Fold count**: from angular extrema of the hem ring radial profile (smooth lightly first) — compare across rounds and against the brief's style (e.g. light fabric many fine folds vs heavy fabric few broad ones).
- **Left/right symmetry**: mirror deviation mean/max compared with the centre plane; natural asymmetry is allowed but a large lean means a setup error.
- **Strain**: edge-length ratio current / initial (99th percentile within ~1.05–1.15 for woven cloth unless stretch is intended); catches over-long drops or too-soft settings.
- **Topology/budget**: no NaN, no zero-area faces, triangle count after solidify/subdivision inside budget, manifold state as expected for a sheet with thickness.
- **Determinism**: same build + params twice → max vertex delta ≤ ~0.1 mm; otherwise bake and record version. Freeze chosen frame and store `<asset>_cloth_params.json` (every setting above, frame range, frozen frame, Blender version, source script hash).
- **Captures — human request only (never per round)**: when the human explicitly asks for visual evidence, capture viewport/solid/wireframe frames (before simulation, mid-fall, frozen; front / side / back / under-skirt; wireframe of the hem and pinned ring). Otherwise verify these views numerically and do not render or screenshot.

The helper `penetrating_verts()` in `structure-and-clipping-playbook.md` works for any closed collider (cone, capsule body). For on-body collision, run it against each collision body.

## 5. Freeze, refine and delivery rules

- Simulation output is a base mesh; after freezing: delete collider and source sheet, clean doubles/spikes, recalc normals, local fold touch-ups, solidify, subdivide last, unwrap UVs, name/collection conventions as in `SKILL.md`.
- Re-check penetration, normals and poly count after every modifier that changes the surface.
- Never export a live Cloth modifier, a simulation cache or the temporary cone. If the collider is conceptually useful later, regenerate it from the script; it must not be in the final object list.
- Keep the parameter table and chosen frame in the loop log and in the project README; without them the result is not reproducible.

## 6. How it plugs into the score-gated loop

- Route is declared on the route card **before** coding ("cloth simulation: cone collider → annulus → pin → cloth → freeze → refine" or "direct mesh: ring loft with designed folds"). No silent shortcut to a cone; if the route changes, log why and restate it.
- Cloth rounds follow the same hard rules: no renders or screenshots unless the human asks, one change set per round, script is the source of truth, data-only evidence pack per round, log every round.
- Parameter tuning is evidence-driven: change one setting at a time, record it, state the expected direction (e.g. "bending 0.4 → 0.25 to increase fold count; expect folds 8 → 14, penetration remains 0"). If the same defect survives two rounds or folds stay wrong, stop nudging numbers — change the setup (segments, pattern slack, cone profile, pin ring) and search a reference technique.
- Scoring: cloth candidates are scored on the same rubric. Shortcut defects (cone used as the garment; collider/modifier left; penetration undeclared; no params) cap the round at ≤ 6 as in `SKILL.md`.
- Subjective boundary: objective proxies (penetration, symmetry, fold count, hem/waist band, strain, budget) are checked by the loop; "do these folds look good on this character", "is this the right hem curve", "does this topology help subdivision" are recorded as open human checks and listed in the ≥ 8 stop report. The loop does not stop below 8 for taste, and does not claim taste is approved.
- Determinism caveat: different Blender versions may produce different cloth results. Record the version; the accepted frozen mesh (not the live sim) is the deliverable; the script reproduces from the recorded parameters on the pinned version.

## 7. Reusable prompt snippets (Chinese)

### 7.1 Skirt route (append to the pre-work / next-round prompt)

```text
制作裙子时，不要直接用圆锥代替。按以下路线执行：
1) 创建圆锥作为临时碰撞体（应用缩放，开启 Collision，位置和半径按腰围/裙长/裙摆目标计算，圆锥闭合）；
2) 创建带中心孔的环形面片作为布料（内径=腰围，径向分段 ≥48，环线 ≥12，初始状态不与圆锥相交）；
3) 最上面一圈顶点建顶点组 Pin_Waist（权重全 1），布料设置里 vertex_group_mass 指定该组、pin_stiffness 0.9；
4) 添加 Cloth（quality 10、bending_stiffness 0.3–0.5、开自碰撞），逐帧播放布料模拟，让面片自然垂落到圆锥上；
5) 在裙摆形状最好的帧冻结：复制评估后的网格、转成普通网格、删除布料修改器；
6) 删除临时圆锥和源面片，清理重复顶点/法线，局部修整不好看的褶皱，加厚度/细分，检查裙摆是否穿进圆锥；
7) Python 负责创建和逐帧跑模拟（headless 也逐帧 frame_set），MCP/视口负责调参数和用数据查穿模（线框/实体截图只在人工要求时做）；
8) 交付时必须是普通网格，不允许保留 Cloth 修改器或临时圆锥。
```

### 7.2 Reporting per cloth round

```text
每轮布料修改后必须报告：本轮改了哪个参数（旧值→新值、预期变化）、当前完整参数表、
冻结帧号、钉固组顶点数与权重、穿透圆锥的顶点数、腰围/裙摆半径与比值、褶皱数量、
左右对称偏差、最大拉伸比、冻结后三角面数与材质数，
以及所用 Blender 版本和脚本哈希。没有这些数据不得宣布完成。
默认不渲染、不截图；模拟前/中/冻结的实体帧和线框截图（前/侧/背/裙底）只在人工明确要求出图时才做。
```

### 7.3 When cloth is the wrong route

```text
以下情况不要跑布料模拟：低模/卡通/远景/批量资产/紧身裙/自带支撑的蓬蓬裙/需要稳定可复现的动画角色服装。
改用直接网格：按腰围、裙长、裙摆半径与褶皱数量生成环线与波浪剖面，检查线框、穿模与面数，并在路线卡里说明选择直接建模的理由。
```

# Structure and Clipping Playbook

Optional deep dive for `SKILL.md` (modeling loop → anti-shortcut route rules). Read this before writing the generator for any multi-part solid asset — buildings, props, vehicles, machines, furniture — and before scoring "structure & editability" or "connection integrity".

Distilled from the user's working notes (2026-01-02) and the skill's existing assembly rules; every rule below is written to be executed by an AI inside the no-render score-gated loop.

## 1. Why AI defaults to big blocks

AI reaches for one primitive as the whole object because:

1. **Primitives are cheapest** — `primitive_cube_add()` scaled into a wall/roof/house is a few lines; planning real walls, thickness, openings and edges is more code.
2. **It watches the final picture** — loop is generate → render → looks-like-a-house → stop. It checks back, interior, wireframe, UV, topology, face count and hierarchy only when told to.
3. **Scripts are good at generating, bad at judgement** — 100 trees are easy; where each twig edge loop belongs is not.
4. **"Make a house" is read as "make something that looks like a house"**, not "make a game-ready asset with separate walls and real openings".
5. **Modifier stacks fake structure** — Cube → Bevel → Solidify → Subdivision looks smooth fast, but the topology does not support openings, animation or editing.

Object ≠ Mesh ≠ Face: one Cube is one Object with 6 Faces, but it is not a building structure. Split can mean two different things: **separate Objects** (select and move independently) or **separate mesh islands inside one Object**. Decide which one the task needs.

## 2. The decomposition principle

> Split what needs independent control; merge what does not — and state why.

| Asset | Keep separate | May merge |
| --- | --- | --- |
| House | door, windows, roof, movable furniture, destructible walls | fixed decoration, floor, non-animated structure |
| Character | body (one continuous mesh), eyes, hair, clothing, weapons | small markings, trims that never move |
| Prop (e.g. lantern) | lid, glass, handle, moving parts | rivets, screws merged into one hardware object or baked |

- Start from **minimal structural units**, then **minimal decorative units**. Do NOT generate a finished whole and then try to split it: an already-closed cube is painful to cut into four walls and leaves overlapping faces, wrong normals and extra vertices.
- Two phases:
  1. **Structure** — floor, walls (with openings left), frames, roof, steps, chimney. Proportions, dimensions, placement only.
  2. **Detail** — handles, peepholes, hinges, muntins, sills, eaves, ridge, bevels.
- Starting with a handle before overall dimensions are locked breaks the scale.

### Minimal-unit table (house)

| Group | Units |
| --- | --- |
| Floor / ceiling | `Floor`, `Ceiling` (separate, real thickness) |
| Walls | `FrontWall`, `BackWall`, `LeftWall`, `RightWall` each with thickness; a wall with an opening splits into `…_Left`, `…_Right`, `…_Top` (and `…_Bottom` for a window sill band) — never a closed box |
| Door | `DoorFrame`, `DoorPanel`, `DoorHandle`, `DoorHinge`; optional `Peephole`, `Lock`, `Threshold` |
| Window | `WindowFrame`, `WindowGlass`, `WindowMuntin`, `Sill`, `Sash`, panes if openable |
| Roof | `Roof_Left`, `Roof_Right`, `Eaves`, `Ridge`, `TileRows`/`RidgeCap` optional |
| Extras | `Steps`, `Chimney`, `Porch`, `Railing` |

Extend the same table by analogy to other assets (bicycle = frame, wheel, tyre, rim, spoke, hub, chain, pedal, crank…). If a unit is not visible or never moves, merge it after the structural pass and say so.

## 3. Dimension-driven placement

Never drop a block "where it looks connected". Declare dimensions once and derive spans:

```python
T = 0.20                 # wall thickness
H = 3.00                 # wall height
DOOR_W, DOOR_H = 1.00, 2.10
WIN_W, WIN_H, SILL_Z = 0.90, 1.20, 0.90
door_x = cx             # centre line
```

- Wall-left width = distance from corner to opening; wall-top height = `H - (SILL_Z + WIN_H)`; etc. Every part placement and dimension is a function of the table.
- Use a **connection map** before code (see `blender-assembly-checklist.md`): each joint, the two parts, which face meets, minimum overlap/insertion.
- **Openings are truly open**: leave the gap empty when splitting the wall — a door is not pasted on a solid wall. Prefer splitting over Boolean; Boolean is a last resort, and if used check for extra vertices, odd topology, overlapping faces, wrong normals and subdivision artifacts afterwards.
- Align wall edges, floor level, roof bottom and door/window centre lines; verify the left/right and front/back views, and the interior, not just the front render.
- Re-derive spans from verified `bound_box` values after transforms; apply scale/rotation before measuring.

## 4. Clipping, gaps and intentional insertion

| Situation | Status | Action |
| --- | --- | --- |
| Frame sunk 0.02–0.05 m into a wall to close gap/light leak | **Intentional** (acceptable) | Declare it: part, distance, reason |
| Coplanar faces (two surfaces in the same plane) | Defect (Z-fighting) | Offset/remove; never leave coincident faces |
| Two walls or roof passing through each other | Defect | Recompute placement/split |
| Door panel sticking out of the wall; frame through whole wall; roof through whole house | Defect | Fix |
| Gap where parts should meet | Defect | Extend/align, then re-check |
| Internal intersection only visible from inside | Defect | Interior check |

Rules:

- Declare every intentional insertion and its distance; "it looks connected" is not a check.
- Forbidden: large-area intersection between any two parts, or an insertion no one can name a reason for.
- Curved/beveled parts need a margin: set `margin_between_parts ≥ bevel_width` (e.g. bevel 0.02 m, gap 0.02 m or declared 0.03 m). Bevel widths can create new intersections that did not exist before.
- Order of operations: **structure → align → openings → clipping check → small bevel → check again → subdivision last**. Never blanket-bevel everything, and never substitute Cube + Subdivision for real structure.
- Inspect: wireframe, isolated part views (only front wall, only door frame, only roof), X-ray, interior, back. Only a final colour render hides clipping.

## 5. File size and hygiene after splitting

Splitting adds objects, mesh data, material slots and hierarchy — usually a small amount for low-poly assets. Real growth comes from bevel segments, subdivision levels, high-res textures, animation, many materials and backups/screenshots. Splitting is a bargain when it buys editability, swapping, door/window animation and game-asset reuse.

Required cleanup before scoring/export:

- duplicate vertices only via Merge by Distance with a conservative distance (too large merges away real detail);
- delete overlapping/coincident faces with care; recalc normals outside; delete orphan data (`bpy.ops.outliner.orphans_purge` or remove unused meshes/materials);
- remove hidden leftovers and old versions; apply unneeded modifiers; cap bevel segments; do not blindly subdivide;
- report: total vertices, total triangles (and tri count per object), material count, duplicate-vertex count, overlapping-face count, `.blend` file size.
- Version split when needed: **dev** (all parts separate) → **game** (merge what never moves) → **export** (cleaned, stats reported). The exported asset must be re-checked after merging and again after export in the target engine (scale, normals, culling, collisions), not only in `.blend`.

## 6. Evidence pack and bpy helpers (data-only, render-free)

Required per round (see `SKILL.md` evidence pack): object list/hierarchy, per-object tri counts, totals, material count, duplicate vertices, overlapping faces, normals, bounds, clipping report, intentional insertions table, `.blend` size. Renders and screenshots (wireframe/back/interior/solid captures) are not part of the per-round pack — produce them only when the human explicitly asks; otherwise verify those views numerically (rays through openings, bounds, normals, BVH overlaps).

Minimal helpers (verify against the running Blender; keep them in `assertions.py`):

```python
import bmesh, json
from mathutils import Vector
from mathutils.bvhtree import BVHTree

def aabb(ob):
    pts = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    return (Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))),
            Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts))))

def aabb_overlaps(objs, eps=1e-6):
    out = []
    boxes = {o.name: aabb(o) for o in objs}
    for i, a in enumerate(objs):
        for b in objs[i + 1:]:
            (amin, amax), (bmin, bmax) = boxes[a.name], boxes[b.name]
            if all(amin[k] < bmax[k] - eps and bmin[k] < amax[k] - eps for k in range(3)):
                out.append((a.name, b.name))
    return out

def bvh_world(ob, dg):
    eo = ob.evaluated_get(dg)
    me = eo.to_mesh()
    bm = bmesh.new(); bm.from_mesh(me); bm.transform(eo.matrix_world)
    tree = BVHTree.FromBMesh(bm)
    bm.free(); eo.to_mesh_clear()
    return tree

def penetrating_verts(cloth_ob, collider_ob, dg, tol=0.002):
    """Vertices of cloth_ob inside a closed collider (cone/body stand-in)."""
    n = 0
    inv = collider_ob.matrix_world.inverted()
    R = collider_ob.matrix_world.to_3x3()
    eo = cloth_ob.evaluated_get(dg); me = eo.to_mesh()
    for v in me.vertices:
        p = cloth_ob.matrix_world @ v.co
        ok, loc, nrm, _ = collider_ob.closest_point_on_mesh(inv @ p)
        if not ok:
            continue
        loc_w = collider_ob.matrix_world @ loc
        nrm_w = (R @ nrm).normalized()
        if (p - loc_w).dot(nrm_w) < -tol:   # inside the surface
            n += 1
    eo.to_mesh_clear()
    return n

def duplicate_verts(me, tol=1e-5):
    seen = {}
    dup = []
    for v in me.vertices:
        key = (round(v.co.x / tol), round(v.co.y / tol), round(v.co.z / tol))
        if key in seen:
            dup.append(v.index)
        seen[key] = v.index
    return dup
```

- AABB overlap is only a broad-phase trigger (rotated/curved parts, deliberate insertions). Confirm contacts with BVH `tree_a.overlap(tree_b)` (returns triangle-index pairs) or point-inside tests; classify each hit as intentional (distance ≤ declared) or defect.
- Overlapping/coincident faces: compare tri centroids/normals inside a small tolerance, or let the project QA script report `zfighting` / `back_to_back`.
- Openings: cast a ray through the door/window centre or check that no wall face covers the opening rectangle.
- Stats JSON: `{"objects": {name: {"tris": n}}, "tris": N, "verts": V, "materials": M, "dups": d, "aabb_pairs": [...], "overlap_pairs": [...], "insertions": [...], "blend_bytes": B}`.

## 7. Python and MCP / viewport roles

- **Python (bpy, headless)** — create from the dimension table, batch, repeat runs, assert, export, keep the generator reproducible.
- **MCP / viewport agent** — read the current scene, list objects, inspect wireframe, select specific parts, check back/interior, discover clipping, then adjust (capture screenshots only when the human asks for them).
- Neither changes the plan: if the plan is "one Cube house", both give a Cube; MCP only makes problems easier to see.
- Every accepted interactive fix goes back into the Python generator (or is recorded as a patch), so the next loop round starts from the script, not from a hand-edited `.blend`.
- A headless-only setup emulates the MCP half with the numeric checks above (viewport captures only when the human asks for them).
- `bpy.ops` often depend on selection/UI state; prefer data APIs (`bpy.data`, `bmesh`, `from_pydata`) for generation. Deciding *where* a loop cut, bevel or support edge belongs is modeling judgement — put it in the route card and the unit table, do not expect the script or MCP to invent it.

## 8. Reusable prompt snippets (Chinese)

### 8.1 Minimal-unit structure

```text
不要使用一个完整的大立方体作为房子主体。必须按照真实建筑结构，把模型拆成尽可能小的构成单位：
前墙、后墙、左墙、右墙分别创建，每面墙有独立厚度；前墙在门窗位置真正留空，并拆成门左/门右/门上方墙体（窗户另加窗下墙体）。
门不能只是一块木板：至少拆成门框、门板、门把手、门铰链（入户门可加猫眼、门锁、门槛）。
窗户不能是贴在墙上的方块：至少拆成窗框、窗玻璃、窗棂、窗台（需要时加窗扇）。
屋顶左右坡分别创建，屋檐、屋脊单独创建；地板、天花板、台阶、烟囱独立。
先建最小结构单位（地板→四面墙→门窗框→屋顶→附属），对齐之后再补最小装饰单位（把手、铰链、窗棂、窗台、檐口、屋脊）。
需要单独移动/做动画的部件保持独立；不需要单独控制的部件最后合并并说明理由。
禁止使用布尔运算代替门窗结构；禁止只提供最终渲染图。
```

### 8.2 Connection and clipping

```text
所有部件必须按照尺寸计算位置，不能随意摆放。门窗位置必须真正留空，禁止把完整墙体贴在门窗后面。
门框和窗框可以少量插入墙体以避免缝隙，但不能穿过墙体；禁止两个部件大面积交叉。
完成后检查重叠面、重复顶点、重合面和法线方向；倒角宽度不能导致部件互相穿插（先对齐、留洞、查穿模，再加小倒角，最后细分）。
必须用数据验证正面、背面、内部和线框（包围盒、射线、法线、穿模报告）；默认不渲染、不截图，截图/渲染只在人工要求时做；如果发现穿模，必须重新调整位置或重新拆分墙体，不能直接宣布完成。
最后说明哪些位置故意保留了少量插入，插入距离是多少。
```

### 8.3 Per-round reporting (append to the loop prompt)

```text
每次修改后重新输出：物体列表与层级、每个物体面数、总顶点数、总三角面数、材质数量、
穿模位置、重叠面数量、重复顶点数量、是否有重合面、每个部件的位置与尺寸、哪些地方故意插入及距离、
.blend 文件大小（纯数据证据；默认不渲染、不截图，截图/渲染只在人工要求时做）。
如果只说“已经完成”而不给这些数据，视为未完成。
以下情况不得宣布完成，必须继续拆分/重做：前墙仍是一个完整物体；门仍只是一块木板；窗户仍只是一个平面；
模型内部无法进入；线框显示大量重叠面；为了完成任务把所有部件合并成一个物体。
```

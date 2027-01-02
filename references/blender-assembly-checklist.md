# Blender Assembly Checklist

Optional deep dive for `SKILL.md`. Read this when a bpy build has multiple connected parts, when a model looks exploded/mis-scaled, or before a large procedural build.

Distilled from `ProfRino/Blender-MCP-Assembly-Skill` (no license file found; ideas only, no text/code copied) and `arjun988/blender-skills` (MIT).

## 1. Connection map before code

Write this as a comment block in the generator before any `bpy` call. Every joint needs two parts, the contacting face/edge, and a minimum overlap (5 mm / 0.005 m).

```text
Connection Map:
  tabletop_bottom (Z=0.725) <-> leg_top (Z=0.735)   overlap: 0.010 m on Z
  leg_bottom (Z=0.000)      <-> floor (Z=0.000)     sits on floor
  stretcher (Z=0.280)       <-> legs (X=+-0.520)    overlap: 0.020 m on X
```

If a part must bridge two existing parts, measure the neighbours first and derive the span. Never hardcode a dimension that has to match another part.

## 2. Primitive math

- Cubes: `bpy.ops.mesh.primitive_cube_add(size=2, location=...)`; then `obj.scale = (hx, hy, hz)` is the half-extent directly. With `size=1`, scale is half of what you expect.
- Cylinders/spheres: `radius` is already the real radius; no factor-of-2 conversion.
- Directional geometry (legs, beams, axles, braces, pipes, rails): build with `bmesh` from explicit start/end points and a cross-section. Do not create a cylinder and rotate it with Euler angles; XYZ order can silently point it along the wrong axis.
- Apply scale immediately after setting it, inside loops:

```python
obj.scale = (hx, hy, hz)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
```

- Subdivision surface pulls geometry inward. Overshoot target boundaries by 10–15% before applying subsurf, or use bevel for structural parts. Verify bounds after applying.

## 3. Helper functions

These are small, dependency-free helpers for a bpy generator. They use the evaluated mesh so modifiers are included.

```python
import bpy
import bmesh
from mathutils import Vector


def world_bounds(name):
    """Return world-space (min, max) for an object, including modifiers."""
    obj = bpy.data.objects[name]
    depsgraph = bpy.context.evaluated_depsgraph_get()
    depsgraph.update()
    eval_obj = obj.evaluated_get(depsgraph)
    mesh = eval_obj.to_mesh()
    try:
        verts = [eval_obj.matrix_world @ v.co for v in mesh.vertices]
    finally:
        eval_obj.to_mesh_clear()
    if not verts:
        raise ValueError(f"{name} has no vertices")
    lo = Vector((min(v.x for v in verts), min(v.y for v in verts), min(v.z for v in verts)))
    hi = Vector((max(v.x for v in verts), max(v.y for v in verts), max(v.z for v in verts)))
    print(f"{name}: X[{lo.x:.4f},{hi.x:.4f}] Y[{lo.y:.4f},{hi.y:.4f}] Z[{lo.z:.4f},{hi.z:.4f}]")
    return lo, hi


def check_overlap(name_a, name_b, axis="z", min_overlap=0.005):
    """Check that two parts physically overlap on one world axis."""
    a_lo, a_hi = world_bounds(name_a)
    b_lo, b_hi = world_bounds(name_b)
    i = "xyz".index(axis.lower())
    overlap = min(a_hi[i], b_hi[i]) - max(a_lo[i], b_lo[i])
    ok = overlap >= min_overlap
    print(f"  {name_a} <-> {name_b} [{axis.upper()}]: {'OK' if ok else 'GAP'} ({overlap:.4f} m)")
    return overlap


def finalize_mesh(name):
    """Apply rotation/scale, set origin to geometry, shade smooth."""
    obj = bpy.data.objects[name]
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="MEDIAN")
    bpy.ops.object.shade_smooth()
    bpy.ops.object.select_all(action="DESELECT")
    return obj


def audit_transforms():
    """All mesh objects should have rotation (0,0,0) and scale (1,1,1)."""
    meshes = sorted((o for o in bpy.data.objects if o.type == "MESH"), key=lambda o: o.name)
    all_ok = True
    for obj in meshes:
        rot = tuple(round(c, 3) for c in obj.rotation_euler)
        scl = tuple(round(c, 3) for c in obj.scale)
        ok = rot == (0.0, 0.0, 0.0) and scl == (1.0, 1.0, 1.0)
        all_ok = all_ok and ok
        print(f"  [{'OK' if ok else '!!'}] {obj.name:30s} rot={rot} scl={scl}")
    print(f"All transforms clean: {all_ok}")
    return all_ok


def make_beam(name, start, end, half_width, half_depth, collection, material=None):
    """Rectangular beam from start to end using explicit bmesh vertices."""
    start, end = Vector(start), Vector(end)
    direction = end - start
    length = direction.length
    if length < 1e-6:
        raise ValueError("zero-length beam")
    forward = direction / length
    up_hint = Vector((0, 0, 1)) if abs(forward.z) < 0.99 else Vector((1, 0, 0))
    right = forward.cross(up_hint).normalized()
    up = right.cross(forward).normalized()

    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    bm = bmesh.new()
    verts = []
    for base in (start, end):
        for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            verts.append(bm.verts.new(base + right * (half_width * sx) + up * (half_depth * sy)))
    for face in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (0, 3, 2, 1), (4, 5, 6, 7)):
        bm.faces.new([verts[i] for i in face])
    bm.to_mesh(mesh)
    bm.free()
    if material is not None:
        obj.data.materials.append(material)
    return obj
```

## 4. Verify after every part

1. Print `world_bounds()` after creating each part.
2. Run `check_overlap()` for every joint in the connection map; fix gaps before continuing.
3. Check evaluated bounds for stray vertices (one vertex metres away shows as a bar across renders).
4. After finalization, run `audit_transforms()`; rotation must be `(0,0,0)` and scale `(1,1,1)`.
5. Check non-manifold edges, loose geometry, interior faces, flipped normals, zero-area faces, and triangle count vs budget.

## 5. Modifier stack order

Preferred order (bottom to top):

1. Mirror — symmetry
2. Array — repetition
3. Solidify — thickness
4. Boolean — cuts (keep live until export prep)
5. Bevel — edge detail
6. Weighted Normal — hard-surface shading
7. Subdivision — only when topology supports it

Rules: apply Mirror only when topology is final; never stack multiple subsurf without support loops; document complex modifier purposes in object custom properties; keep modifiers live in the master `.blend` and apply on the export copy.

## 6. Headless run and source protection

```bash
blender -b -P generate_scene.py -- --output scene.blend
```

- Inspect logs for `traceback|error|exception` even when the process exits 0; wrappers can hide Python failures.
- Pack textures with `bpy.ops.file.pack_all()` (not `bpy.ops.wm.pack_all()`).
- Call `depsgraph.update()` before reading evaluated meshes or derived dimensions.
- Do not assume removed APIs such as `Mesh.calc_normals()` exist in current Blender.
- Never overwrite the master `.blend` from a generator by accident; write to an explicit/versioned path and export from a copy.
- Derive cameras from actual scene bounds; aim with `(target - camera.location).to_track_quat("-Z", "Y")`; when rendering (human request only), check framing, horizon and occlusion in the saved render.

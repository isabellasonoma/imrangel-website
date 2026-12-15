#!/usr/bin/env python3
"""Draw the Wardrobe Robot figures from the striped shirt's scan and pipeline run.

Rebuilds the automatic isolation for the striped shirt from the views its
pipeline run cached (no models are run), then renders each stage in the
site's palette, all from the same front camera and framing:

    work-wardrobe-hero.jpg         raw scan beside the isolated garment
    work-wardrobe-scan.jpg         the raw scan alone, the 3D viewer's poster
    work-wardrobe-step-find.jpg    all 12 views, SAM's mask outlined
    work-wardrobe-step-see.png     how many views see each face
    work-wardrobe-step-decide.png  the graph cut; faces it changed from the vote in amber
    work-wardrobe-step-smooth.png  close-up of the cut line before and after

Needs a wardrobe-robot checkout *with its local data/* (meshes and the
isolated/auto/ cache), plus numpy, Pillow, scipy and PyMaxflow. Output lands
in raw-images/Images; ``npm run images`` sizes it into src/assets/images.

    python scripts/make_wardrobe_figures.py --source ../wardrobe-robot
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "raw-images" / "Images"
BLUE = "data/garments/dfb22ece-47e7-4d1a-ac02-6a8bc891920a"

# Site palette (src/styles/tokens.css), plus a warm clay for "not garment"
# and one amber accent.
GROUND = (247, 247, 245)    # --color-surface-sunken: every figure's background
BRAND = np.array([1, 107, 1])
GARMENT = np.array([62, 128, 84])
CLAY = np.array([214, 190, 176])
PALE = np.array([238, 236, 228])
AMBER = np.array([222, 150, 20])
INK = np.array([40, 52, 64])

SIZE = 1400          # render resolution; figures are cropped from it
YAW, PITCH = 0, 0    # the scan's front, straight on


def render(verts, faces, colors, center, radius, mv, shade=True, mask=None):
    """Painter's-algorithm render onto the figure ground, optionally lit.

    Flat map colours get a soft Lambert term from each face's normal so the
    garment still reads as a 3D shape. `mask` limits drawing to some faces.
    """
    sx, sy, sz = mv.project(verts, YAW, PITCH, SIZE, center, radius)
    f = faces if mask is None else faces[mask]
    c = colors if mask is None else colors[mask]
    if shade:
        p = np.stack([sx, -sy, sz], axis=1)
        n = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])
        nz = np.abs(n[:, 2]) / (np.linalg.norm(n, axis=1) + 1e-12)
        c = np.clip(c * (0.70 + 0.30 * nz)[:, None], 0, 255)
    img = Image.new("RGB", (SIZE, SIZE), GROUND)
    d = ImageDraw.Draw(img)
    for i in np.argsort(sz[f].mean(axis=1)):
        a, b, k = f[i]
        d.polygon([(sx[a], sy[a]), (sx[b], sy[b]), (sx[k], sy[k])],
                  fill=tuple(int(x) for x in c[i]))
    return img


def frame(verts, center, radius, mv, pad=0.06):
    """One square crop box that fits the whole scan, shared by every figure."""
    sx, sy, _ = mv.project(verts, YAW, PITCH, SIZE, center, radius)
    x0, x1, y0, y1 = sx.min(), sx.max(), sy.min(), sy.max()
    side = max(x1 - x0, y1 - y0) * (1 + 2 * pad)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    return tuple(int(v) for v in (cx - side / 2, cy - side / 2, cx + side / 2, cy + side / 2))


def crop_to(img, box):
    """Crop that pads with the figure ground, never black, past the image edge."""
    x0, y0, x1, y1 = box
    out = Image.new("RGB", (x1 - x0, y1 - y0), GROUND)
    out.paste(img, (-x0, -y0))
    return out


def ramp(t, stops):
    t = np.clip(t, 0, 1)[:, None]
    out = np.zeros((len(t), 3))
    for (t0, c0), (t1, c1) in zip(stops[:-1], stops[1:]):
        inside = (t >= t0) & (t <= t1)
        out = np.where(inside, c0 + (t - t0) / (t1 - t0) * (c1 - c0), out)
    return out


def view_tile(view, tile_w, tile_h, outline_px=19):
    """One cached pipeline view: garment in colour, the rest faded, and SAM's
    mask traced in amber along its actual edge.

    The cached render has a flat (220, 220, 220) background; it becomes the
    figure ground. The tile is cropped portrait around the scan.
    """
    from PIL import ImageFilter

    rgb = np.asarray(view.rgb).astype(float)
    background = np.all(rgb == 220, axis=2)
    ground = np.array(GROUND, dtype=float)
    out = np.where(view.mask[..., None], rgb, rgb * 0.28 + ground * 0.72)
    out[background] = ground
    # The outline: a band where the dilated mask and the eroded mask differ.
    m = Image.fromarray(view.mask.astype(np.uint8) * 255)
    k = outline_px | 1
    band = np.asarray(m.filter(ImageFilter.MaxFilter(k))) != np.asarray(m.filter(ImageFilter.MinFilter(3)))
    out[band] = AMBER
    img = Image.fromarray(out.astype(np.uint8))

    ys, xs = np.nonzero(~background)
    cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    h = (ys.max() - ys.min()) * 1.10
    w = h * tile_w / tile_h
    box = (int(cx - w / 2), int(cy - h / 2), int(cx + w / 2), int(cy + h / 2))
    return crop_to(img, box).resize((tile_w, tile_h), Image.LANCZOS)


def save_grid(views, fname, size=1600, cols=4, gap=14):
    rows = -(-len(views) // cols)
    tile_w = (size - gap * (cols + 1)) // cols
    tile_h = (size - gap * (rows + 1)) // rows
    grid = Image.new("RGB", (size, size), (255, 255, 255))
    for i, v in enumerate(views):
        r, c = divmod(i, cols)
        grid.paste(view_tile(v, tile_w, tile_h),
                   (gap + c * (tile_w + gap), gap + r * (tile_h + gap)))
    grid.save(OUT / fname, quality=92)
    print(f"  {fname}")


def load_views(cache, name, mv):
    views = []
    for yaw, pitch in mv.DEFAULT_VIEWS:
        stem = cache / f"{name}_y{yaw:03d}_p{pitch:02d}"
        z = np.load(stem.with_suffix(".npz"))
        meta = json.loads(stem.with_suffix(".json").read_text())
        views.append(mv.View(yaw, pitch, Image.open(stem.with_suffix(".png")).convert("RGB"),
                             z["screen"], z["visible"], z["mask"] if meta["has_mask"] else None,
                             np.array(meta["box"]) if meta["box"] else None, meta["score"],
                             meta["note"]))
    return views


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--source", type=Path, required=True, help="wardrobe-robot checkout")
    args = parser.parse_args()

    sys.path.insert(0, str(args.source / "lib" / "reconstruction"))
    from wardrobe_reconstruction import multiview as mv
    from wardrobe_reconstruction.isolate_by_sam import compute_face_colors, load_obj

    gdir = args.source / BLUE
    obj = gdir / "mannequin_scan" / "blueshirt.obj"
    r = load_obj(obj)
    verts, uvs, fv, fu = r[0], r[1], r[2], r[3]
    tex = compute_face_colors(obj, uvs, fu, r[4] if len(r) > 4 else None).astype(float)
    center = verts.mean(axis=0)
    radius = np.linalg.norm(verts - center, axis=1).max()

    views = load_views(gdir / "isolated" / "auto", "blueshirt", mv)
    if len(views[0].visible) != len(fv):
        sys.exit("cached views are for a different mesh; re-run the pipeline first")
    res = mv.isolate(views, verts, fv, tex.astype(np.uint8))
    print(f"  {res.stats['final_keep']:,} of {len(fv):,} faces kept")

    box = frame(verts, center, radius, mv)
    OUT.mkdir(parents=True, exist_ok=True)

    def save(img, fname, crop=box, size=1000):
        img = crop_to(img, crop).resize((size, size), Image.LANCZOS)
        if fname.endswith(".jpg"):
            img.save(OUT / fname, quality=92)
        else:
            img.save(OUT / fname, optimize=True)
        print(f"  {fname}")

    # Hero: the scan as captured, and the garment the pipeline cuts out.
    before = crop_to(render(verts, fv, tex, center, radius, mv, shade=False), box)
    after = crop_to(render(res.verts, fv, tex, center, radius, mv, shade=False, mask=res.keep), box)
    side = before.width
    hero = Image.new("RGB", (side * 2, side), GROUND)
    hero.paste(before, (0, 0))
    hero.paste(after, (side, 0))
    hero.resize((1800, 900), Image.LANCZOS).save(OUT / "work-wardrobe-hero.jpg", quality=92)
    print("  work-wardrobe-hero.jpg")
    # The 3D viewer's poster: the scan as captured, same framing and ground.
    before.resize((1000, 1000), Image.LANCZOS).save(OUT / "work-wardrobe-scan.jpg", quality=92)
    print("  work-wardrobe-scan.jpg")

    # 1. Find: all 12 views the pipeline rendered, in its own order (8 around,
    #    then 4 from above), each with the garment in full colour, the rest
    #    faded and GroundingDINO's box in amber. Portrait tiles in a 4 x 3 grid
    #    make a square, so the card matches the other steps.
    save_grid(views, "work-wardrobe-step-find.jpg")

    # 2. See: how many of the 12 views can see each face, pale sand for one
    #    view deepening to slate for eight or more. Faces no view sees (mostly
    #    the form hidden behind the shirt) are amber where they show at all.
    # Most faces are seen by 3-6 views, so the ramp spreads 1..7 views across
    # four stops rather than running linearly to 12.
    seen = res.seen.astype(float)
    see = ramp((seen - 1) / 6, [(0, np.array([238, 226, 196])), (0.33, np.array([168, 206, 198])),
                                (0.66, np.array([72, 128, 146])), (1, np.array([28, 44, 72]))])
    see[seen == 0] = AMBER
    save(render(verts, fv, see, center, radius, mv), "work-wardrobe-step-see.png")

    # 3. Decide: kept vs removed. Faces where the whole-mesh graph cut
    #    overruled the plain vote are outlined in amber so they read at size.
    cut = np.where(res.keep[:, None], GARMENT, CLAY).astype(float)
    decide = render(verts, fv, cut, center, radius, mv)
    changed = (res.keep != res.majority) & mv.render_view(
        verts, fv, cut.astype(np.uint8), YAW, PITCH, SIZE, center=center, radius=radius).visible
    sx, sy, _ = mv.project(verts, YAW, PITCH, SIZE, center, radius)
    d = ImageDraw.Draw(decide)
    for a, b, k in fv[changed]:
        d.polygon([(sx[a], sy[a]), (sx[b], sy[b]), (sx[k], sy[k])],
                  fill=tuple(AMBER), outline=tuple(AMBER), width=3)
    save(decide, "work-wardrobe-step-decide.png")

    # 4. Smooth: a close-up of the V neckline's cut line, original in grey,
    #    smoothed in green. The V's point is the lowest cut edge in a narrow
    #    band down the middle of the garment's upper half.
    edges = mv.cut_edges(fv, res.keep)
    bx, by, _ = mv.project(verts, YAW, PITCH, SIZE, center, radius)
    ax, ay, _ = mv.project(res.verts, YAW, PITCH, SIZE, center, radius)
    kept_v = np.unique(fv[res.keep])
    gx0, gx1 = bx[kept_v].min(), bx[kept_v].max()
    gy0, gy1 = by[kept_v].min(), by[kept_v].max()
    mx, my = bx[edges].mean(axis=1), by[edges].mean(axis=1)
    band = (np.abs(mx - (gx0 + gx1) / 2) < 0.06 * (gx1 - gx0)) & (my < gy0 + 0.5 * (gy1 - gy0))
    tip = int(np.flatnonzero(band)[np.argmax(my[band])])
    win = 0.34 * (gx1 - gx0)
    cx, cy = mx[tip], my[tip] - 0.32 * win
    crop = (int(cx - win / 2), int(cy - win / 2), int(cx + win / 2), int(cy + win / 2))
    z = 1000 / win
    # The real fabric, so the V reads as a neckline; the lines in light grey
    # (before) and amber (after) stand out against the blue.
    base = render(res.verts, fv, tex, center, radius, mv, shade=False, mask=res.keep)
    close = crop_to(base, crop).resize((1000, 1000), Image.BICUBIC)
    d = ImageDraw.Draw(close)
    for xs, ys, colour, width in ((bx, by, (235, 235, 235), 8), (ax, ay, tuple(AMBER), 5)):
        for a, b in edges:
            p0 = ((xs[a] - crop[0]) * z, (ys[a] - crop[1]) * z)
            p1 = ((xs[b] - crop[0]) * z, (ys[b] - crop[1]) * z)
            d.line([p0, p1], fill=colour, width=width)
    close.save(OUT / "work-wardrobe-step-smooth.png", optimize=True)
    print("  work-wardrobe-step-smooth.png")


if __name__ == "__main__":
    main()

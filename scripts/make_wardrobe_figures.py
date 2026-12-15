#!/usr/bin/env python3
"""Compose the Wardrobe Robot figures from that project's debug screenshots.

Panels are taken from ``docs/`` in a wardrobe-robot checkout and laid out side
by side with captions. Output lands in ``raw-images/Images`` beside the other
raw sources; ``npm run images`` then sizes them into ``src/assets/images``.

The e-commerce segmentation overlays are drawn over retailers' product photos
of real models. Those are not mine to publish, so they are flattened here into
two-tone silhouettes: the mask the method produced, with no photograph left in
it.

Usage::

    python scripts/make_wardrobe_figures.py --source ../wardrobe-robot
"""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "raw-images" / "Images"

# Site tokens (src/styles/tokens.css), plus a muted clay for "not garment".
BRAND = (1, 107, 1)
INK = (17, 17, 17)
MUTED = (107, 107, 107)
SUNKEN = (247, 247, 245)
WHITE = (255, 255, 255)
CLAY = (214, 168, 150)
AMBER = (214, 160, 20)

TILE = 640
GAP = 28
PAD = 36
LABEL_H = 74


def _font(size: int) -> ImageFont.FreeTypeFont:
    for name in ("georgia.ttf", "Georgia.ttf", "DejaVuSerif.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def _fit(img: Image.Image, box: int) -> Image.Image:
    img = img.copy()
    img.thumbnail((box, box), Image.LANCZOS)
    return img


def board(
    panels: list[tuple[Image.Image, str, str]],
    dest: Path,
    tile: int = TILE,
    columns: int | None = None,
) -> None:
    """Lay panels out in a grid, each on a sunken tile with a two-line label."""
    title_font, note_font = _font(30), _font(22)
    cols = columns or len(panels)
    rows = -(-len(panels) // cols)
    cell_h = tile + LABEL_H
    w = PAD * 2 + cols * tile + (cols - 1) * GAP
    h = PAD * 2 + rows * cell_h + (rows - 1) * GAP
    canvas = Image.new("RGB", (w, h), WHITE)
    draw = ImageDraw.Draw(canvas)
    for i, (img, title, note) in enumerate(panels):
        x = PAD + (i % cols) * (tile + GAP)
        y = PAD + (i // cols) * (cell_h + GAP)
        draw.rectangle([x, y, x + tile - 1, y + tile - 1], fill=SUNKEN)
        fitted = _fit(img.convert("RGBA"), tile - 32)
        ox = x + (tile - fitted.width) // 2
        oy = y + (tile - fitted.height) // 2
        canvas.paste(fitted, (ox, oy), fitted)
        draw.text((x, y + tile + 14), title, font=title_font, fill=INK)
        draw.text((x, y + tile + 48), note, font=note_font, fill=MUTED)
    canvas.save(dest)
    print(f"  {dest.name}  {canvas.width}x{canvas.height}")


def silhouette(path: Path) -> Image.Image:
    """Flatten a green/red segmentation overlay into a two-tone mask.

    Green-dominant pixels were classified as garment, red-dominant as body;
    near-white is background. The GroundingDINO box (yellow) is kept as an
    amber outline and the face-detection box (cyan) as a grey one.
    """
    rgba = np.asarray(Image.open(path).convert("RGBA")).astype(int)
    r, g, b, a = rgba[..., 0], rgba[..., 1], rgba[..., 2], rgba[..., 3]
    out = np.zeros((*r.shape, 4), dtype=np.uint8)

    background = (a < 40) | ((r > 235) & (g > 235) & (b > 235))
    box = (r > 200) & (g > 180) & (b < 90) & ~background
    face_box = (r < 90) & (g > 180) & (b > 180) & ~background
    garment = (g > r) & ~background & ~box & ~face_box
    body = ~background & ~garment & ~box & ~face_box

    out[garment] = (*BRAND, 255)
    out[body] = (*CLAY, 255)
    out[box] = (*AMBER, 255)
    out[face_box] = (*MUTED, 255)
    return Image.fromarray(out, "RGBA")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--source", type=Path, required=True, help="wardrobe-robot checkout")
    args = parser.parse_args()

    iso = args.source / "docs" / "isolation"
    ecom = args.source / "docs" / "ecommerce-debug"
    OUT.mkdir(parents=True, exist_ok=True)

    # The 3D viewer's poster: the raw scan, as it looks before isolation.
    Image.open(iso / "blueshirt_render.png").convert("RGB").save(OUT / "work-wardrobe-scan.png")

    # The lead: the striped shirt, start to finish. Its clean cut is the
    # colour classifier's (Method 3), not SAM's, so that is what is shown.
    board(
        [
            (Image.open(iso / "blueshirt_render.png"),
             "1 · Scan", "On the dress form: 304,429 faces"),
            (Image.open(iso / "seg_viz.png"),
             "2 · Classify", "Each face by its texture colour"),
            (Image.open(iso / "blueshirt_isolated_viewer.png"),
             "3 · Cut", "Form, neck and stand dropped"),
            (Image.open(iso / "blueshirt_textured_viewer.png"),
             "4 · Re-texture", "UVs untouched, so the stripes return"),
        ],
        OUT / "work-wardrobe-blueshirt.png",
        columns=2,
    )

    # The automatic pipeline, stage by stage, from the images
    # apps/pipeline/isolate_auto.py publishes for the striped shirt.
    st = "blueshirt_stage_"
    board(
        [
            (Image.open(iso / "blueshirt_views.png"),
             "1 · Find", "12 renders: GroundingDINO box, SAM mask"),
            (Image.open(iso / f"{st}visibility_y0.png"),
             "2 · See", "Darker: seen by more views"),
            (Image.open(iso / f"{st}vote_y0.png"),
             "3 · Vote", "Share of views with it in the mask"),
            (Image.open(iso / f"{st}cut_graphcut.png"),
             "4 · Cut", "Graph cut; yellow faces it changed"),
            (Image.open(iso / f"{st}edge_before.png"),
             "5 · Edge, before", "The cut line, zoomed in"),
            (Image.open(iso / f"{st}edge_after.png"),
             "6 · Edge, after", "Smoothed; grey is the old line"),
        ],
        OUT / "work-wardrobe-auto.png",
        columns=3,
    )

    board(
        [
            (Image.open(iso / "polkajacket_render_front_prompt.png"),
             "1 · Click", "Green on the garment, red on the form"),
            (Image.open(iso / "polkajacket_render_front_mask.png"),
             "2 · Segment", "SAM turns the clicks into a mask"),
            (Image.open(iso / "polkajacket_seg_front.png"),
             "3 · Keep", "Each mesh face is tested against it"),
        ],
        OUT / "work-wardrobe-sam.png",
    )

    board(
        [
            (Image.open(iso / "icp_result.png"),
             "Subtract the mannequin", "The stand survives; the chest tears"),
        ],
        OUT / "work-wardrobe-dead-ends.png",
    )

    board(
        [
            (Image.open(iso / "polkajacket_seg_front.png"),
             "LiDAR · Scaniverse", "One 8K texture atlas"),
            (Image.open(iso / "polkajacket_luma_seg_front.png"),
             "Video · Luma AI", "Same clicks; a patchier mask"),
        ],
        OUT / "work-wardrobe-luma.png",
    )

    # Photo 03 of the six reads most clearly: each method fails visibly
    # differently, and the last is clean.
    stem = "GIA18176-VESPERA-MINI-DRESS-BROWN-03.png"
    board(
        [
            (silhouette(ecom / "v045" / stem), "A · Colour", "Skin and dress share a hue"),
            (silhouette(ecom / "sam" / stem), "D · SAM, one point", "It spills onto arms and legs"),
            (silhouette(ecom / "sam-v4" / stem), "G · SAM, more points", "Close; loses the hem by the hands"),
            (silhouette(ecom / "grounded-dress-v2" / stem), "I · Grounded-SAM", "A text box bounds it"),
        ],
        OUT / "work-wardrobe-photo-methods.png",
        columns=2,
    )


if __name__ == "__main__":
    main()

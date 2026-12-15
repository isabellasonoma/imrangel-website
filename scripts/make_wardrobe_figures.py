#!/usr/bin/env python3
"""Compose the Wardrobe Robot figures from that project's debug screenshots.

Panels are taken from ``docs/`` in a wardrobe-robot checkout and laid out side
by side with captions. Output lands in ``raw-images/Images`` beside the other
raw sources; ``npm run images`` then sizes them into ``src/assets/images``.

Usage::

    python scripts/make_wardrobe_figures.py --source ../wardrobe-robot
"""

from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "raw-images" / "Images"

# Site tokens (src/styles/tokens.css).
INK = (17, 17, 17)
MUTED = (107, 107, 107)
SUNKEN = (247, 247, 245)
WHITE = (255, 255, 255)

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
    """Lay panels out in a grid, each on a sunken tile with a two-line label.

    A short last row is centred.
    """
    title_font, note_font = _font(30), _font(22)
    cols = columns or len(panels)
    rows = -(-len(panels) // cols)
    cell_h = tile + LABEL_H
    w = PAD * 2 + cols * tile + (cols - 1) * GAP
    h = PAD * 2 + rows * cell_h + (rows - 1) * GAP
    canvas = Image.new("RGB", (w, h), WHITE)
    draw = ImageDraw.Draw(canvas)
    for i, (img, title, note) in enumerate(panels):
        row, col = divmod(i, cols)
        in_row = min(cols, len(panels) - row * cols)
        indent = (cols - in_row) * (tile + GAP) // 2
        x = PAD + indent + col * (tile + GAP)
        y = PAD + row * (cell_h + GAP)
        draw.rectangle([x, y, x + tile - 1, y + tile - 1], fill=SUNKEN)
        fitted = _fit(img.convert("RGBA"), tile - 32)
        ox = x + (tile - fitted.width) // 2
        oy = y + (tile - fitted.height) // 2
        canvas.paste(fitted, (ox, oy), fitted)
        draw.text((x, y + tile + 14), title, font=title_font, fill=INK)
        draw.text((x, y + tile + 48), note, font=note_font, fill=MUTED)
    canvas.save(dest)
    print(f"  {dest.name}  {canvas.width}x{canvas.height}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--source", type=Path, required=True, help="wardrobe-robot checkout")
    args = parser.parse_args()

    iso = args.source / "docs" / "isolation"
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
    # apps/pipeline/isolate_auto.py publishes for the striped shirt. Its
    # "after" edge image already draws the original line in grey, so it
    # shows the smoothing on its own.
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
            (Image.open(iso / f"{st}edge_after.png"),
             "5 · Line smoothing", "Red: smoothed cut · grey: before"),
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


if __name__ == "__main__":
    main()

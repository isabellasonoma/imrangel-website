#!/usr/bin/env python3
"""Turn the raw photo archive into the web-sized source set the site is built from.

The originals are full-resolution scans and camera files (~286 MB) that never
belong in git. This script produces the committed source set in
``src/assets/images``: normalised filenames, EXIF stripped, bounded dimensions.

Astro's image pipeline takes it from there, emitting the responsive AVIF/WebP
variants at build time, so this only has to solve three problems:

1. **Case sensitivity.** The archive mixes ``.JPG``, ``.JPEG`` and ``.jpg``.
   Windows does not care; Linux hosts do. Everything is normalised to lowercase.
2. **Privacy.** Camera files carry EXIF, including GPS coordinates. Re-encoding
   through Pillow without the EXIF block drops it.
3. **Size.** A 30 MB scan is not a web asset.

Usage::

    python scripts/optimize_images.py                 # raw-images/Images -> src/assets/images
    python scripts/optimize_images.py --check         # report only, write nothing
    python scripts/optimize_images.py --src DIR --out DIR
"""

from __future__ import annotations

import argparse
import sys
from dataclasses import dataclass
from pathlib import Path

from PIL import Image

# Sources are bounded on their long edge. These are the *largest* size the site
# would ever serve, not the size it usually serves: Astro derives the smaller
# responsive variants from here, so anything above the display ceiling is pure
# repository weight.
GALLERY_MAX_EDGE = 1400   # grid cells render around 600 CSS px, so this covers 2x DPI
FEATURE_MAX_EDGE = 1800   # project cards and the about portrait
HERO_MAX_EDGE = 2200      # full-bleed, so it needs the most headroom
GRAPHIC_MAX_EDGE = 1400   # flat art: the polygon motif and thesis figures
SCREEN_MAX_EDGE = 2880    # app screenshots open full size in the lightbox, small print included

GALLERY_QUALITY = 80
FEATURE_QUALITY = 82

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SRC = REPO_ROOT / "raw-images" / "Images"
DEFAULT_OUT = REPO_ROOT / "src" / "assets" / "images"
PUBLIC_DIR = REPO_ROOT / "public"


@dataclass(frozen=True)
class Asset:
    """One image the site actually references."""

    source: str
    target: str
    max_edge: int = FEATURE_MAX_EDGE
    quality: int = FEATURE_QUALITY
    #: Written to ``public/`` instead of ``src/assets/images``. Used for assets
    #: referenced by URL rather than imported, such as the favicon.
    to_public: bool = False

    @property
    def is_graphic(self) -> bool:
        return self.target.endswith(".png")


# Only images the site references are carried over; the archive holds many more.
# Named assets get descriptive targets. Gallery photos keep their original stems
# (lowercased) because renaming photographs sight-unseen invites mislabelling.
NAMED_ASSETS: tuple[Asset, ...] = (
    # Site furniture
    Asset("output-onlinepngtools.png", "favicon.png", max_edge=512, to_public=True),
    Asset("Rectangle_20.png", "nav-highlight.png", max_edge=512),
    Asset("Polygon 2.png", "polygon-left.png", max_edge=GRAPHIC_MAX_EDGE),
    Asset("Polygon 3.png", "polygon-right.png", max_edge=GRAPHIC_MAX_EDGE),
    Asset("Polygon 37.png", "polygon-banner.png", max_edge=GRAPHIC_MAX_EDGE),
    # Home
    Asset("IMG1608-R01-015A.jpg", "home-feature-01.jpg"),
    Asset("test2.jpg", "home-feature-02.jpg"),
    # About
    Asset("paddle.jpg", "about-portrait.jpg"),
    # Portfolio: thesis
    Asset("3150-07.jpg", "portfolio-hero.jpg", max_edge=HERO_MAX_EDGE),
    Asset("storage.jpg", "thesis-cover.jpg"),
    Asset("thesis1.png", "thesis-figure-1.png", max_edge=GRAPHIC_MAX_EDGE),
    Asset("thesis2.png", "thesis-figure-2.png", max_edge=GRAPHIC_MAX_EDGE),
    Asset("thesis3.png", "thesis-figure-3.png", max_edge=GRAPHIC_MAX_EDGE),
    Asset("thesis4.png", "thesis-figure-4.png", max_edge=GRAPHIC_MAX_EDGE),
    # Portfolio: data projects
    Asset("IMG1608-R01-018A.jpg", "project-cordell-bank.jpg"),
    Asset("3150-04.jpg", "project-hk-ipo.jpg"),
    Asset("IMG1607-R01-035A.jpg", "project-zillow.jpg"),
    Asset("IMG1607-R01-027A.jpg", "project-vaccine.jpg"),
    # Portfolio: personal and freelance work. Screenshots are of the user's
    # own apps and data.
    Asset("work-karstr-browse.png", "work-karstr-browse.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    Asset("work-karstr-clip-card.png", "work-karstr-clip-card.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    Asset("work-karstr-md-preview.png", "work-karstr-md-preview.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    Asset("work-karstr-annotator.png", "work-karstr-annotator.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    Asset("work-karstr-notes-board.png", "work-karstr-notes-board.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    Asset("work-karstr-notes-grid.png", "work-karstr-notes-grid.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    Asset("work-karstr-sam-board.png", "work-karstr-sam-board.jpg", quality=86),
    # The Karstr page: captured headless at 1440x900 @2x from a scratch copy of the vault.
    Asset("work-karstr-page-items.png", "work-karstr-page-items.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    Asset("work-karstr-connected.png", "work-karstr-connected.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    Asset("work-karstr-museum-record.png", "work-karstr-museum-record.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    Asset("work-karstr-reader.png", "work-karstr-reader.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    Asset("work-karstr-vocab.png", "work-karstr-vocab.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    Asset("work-karstr-recipe.png", "work-karstr-recipe.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    Asset("work-karstr-calendar.png", "work-karstr-calendar.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    Asset("work-karstr-notes-flow.png", "work-karstr-notes-flow.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    Asset("work-karstr-notes-poster.png", "work-karstr-notes-poster.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    Asset("work-karstr-trace.png", "work-karstr-trace.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    Asset("work-karstr-anemones.png", "work-karstr-anemones.jpg", max_edge=SCREEN_MAX_EDGE, quality=86),
    # Collages only, no app around them: the board cropped to its canvas, the poster re-rendered
    # by wishlist-clipper prototypes/kelp/collage.py from collages.json "evren" without
    # its date, time and venue text layers.
    # The auction poster: note 34 (NSS V3)'s board preview, wishlist-clipper server/journal-previews/34.png.
    Asset("work-karstr-poster.png", "work-karstr-poster.jpg", quality=88),
    Asset("work-karstr-board-collage.png", "work-karstr-board-collage.jpg", quality=88),
    Asset("work-karstr-evren.png", "work-karstr-evren.jpg", quality=88),
    # Wardrobe Robot boards come from scripts/make_wardrobe_figures.py.
    Asset("work-wardrobe-hero.jpg", "work-wardrobe-hero.jpg", quality=86),
    Asset("work-wardrobe-scan.jpg", "work-wardrobe-scan.jpg", quality=86),
    Asset("work-wardrobe-step-find.jpg", "work-wardrobe-step-find.jpg", quality=86),
    Asset("work-wardrobe-step-see.png", "work-wardrobe-step-see.png"),
    Asset("work-wardrobe-step-decide.png", "work-wardrobe-step-decide.png"),
    Asset("work-wardrobe-step-smooth.png", "work-wardrobe-step-smooth.jpg", quality=86),
    Asset("IMG1608-R01-023A.jpg", "project-wardrobe.jpg"),
    Asset("seals.jpg", "project-sct.jpg"),
)

# Photo-journal galleries, in the archive's own spelling.
GALLERY_SOURCES: tuple[str, ...] = (
    # Hong Kong
    "hk1.jpg", "hk2.jpg", "hk3.jpg", "hk5.jpg", "hk6.JPG",
    "chk4.JPG", "chk5.JPG", "chk6.JPG", "chk7.JPG", "chk8.jpg",
    # Scandinavia
    "scan2.JPG", "scan3.JPG", "scan4.JPG", "scan5.JPG",
    # Sonoma Coast
    "jenner1.jpg", "jenner2.jpg", "jenner3.jpg", "jenner5.jpg",
    "jenner7.jpg", "jenner11.jpg", "bc7.JPG", "thx5.JPG",
    # Bavaria
    "wb1.jpg", "wb2.jpg", "wb3.jpg", "wb4.jpg", "wb5.jpg",
    "wb6.jpg", "wb7.jpg", "wb8.jpg", "wb9.jpg", "wb10.JPG",
    # The Northwest
    "bc1.JPG", "bc2.JPG", "bc5.JPG", "soco3.JPEG",
    # Ciudad de Mexico
    "df1.jpg", "df2.jpg", "df3.jpg", "df4.jpg", "df5.jpg", "df6.jpg",
    # Isle of Skye
    "scot1.JPG", "scot2.JPG", "scot3.JPG", "scot4.JPG", "scot5.JPG",
    "scot6.JPG", "scot7.JPG", "scot8.JPG", "scot9.JPG", "scot10.JPG",
)


def _gallery_target(source: str) -> str:
    """``soco3.JPEG`` -> ``soco3.jpg``. Lowercase stem, canonical extension."""
    return f"{Path(source).stem.lower()}.jpg"


def build_manifest() -> list[Asset]:
    gallery = [
        Asset(src, _gallery_target(src), GALLERY_MAX_EDGE, GALLERY_QUALITY)
        for src in GALLERY_SOURCES
    ]
    return [*NAMED_ASSETS, *gallery]


def _fit(image: Image.Image, max_edge: int) -> Image.Image:
    """Downscale so the long edge is at most ``max_edge``. Never upscales."""
    if max(image.size) <= max_edge:
        return image
    scale = max_edge / max(image.size)
    target = (round(image.width * scale), round(image.height * scale))
    return image.resize(target, Image.LANCZOS)


def process(asset: Asset, src_dir: Path, out_dir: Path) -> tuple[int, int]:
    """Write one optimised image. Returns ``(source_bytes, output_bytes)``."""
    src_path = src_dir / asset.source
    destination = PUBLIC_DIR if asset.to_public else out_dir
    destination.mkdir(parents=True, exist_ok=True)
    out_path = destination / asset.target

    with Image.open(src_path) as image:
        # Honour the orientation tag before discarding EXIF, or portrait shots
        # come out sideways.
        from PIL import ImageOps

        image = ImageOps.exif_transpose(image)

        image = _fit(image, asset.max_edge)

        if asset.is_graphic:
            if image.mode not in ("RGBA", "P", "L"):
                image = image.convert("RGBA")
            # No exif kwarg: metadata is dropped by omission.
            image.save(out_path, "PNG", optimize=True)
        else:
            if image.mode != "RGB":
                image = image.convert("RGB")
            image.save(
                out_path,
                "JPEG",
                quality=asset.quality,
                optimize=True,
                progressive=True,
            )

    return src_path.stat().st_size, out_path.stat().st_size


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--src", type=Path, default=DEFAULT_SRC)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument(
        "--check",
        action="store_true",
        help="Report which sources are missing without writing anything.",
    )
    args = parser.parse_args()

    if not args.src.is_dir():
        print(f"error: source directory not found: {args.src}", file=sys.stderr)
        print("Unzip the photo archive there first (see README).", file=sys.stderr)
        return 1

    manifest = build_manifest()
    missing = [a for a in manifest if not (args.src / a.source).is_file()]

    if missing:
        print(f"warning: {len(missing)} source image(s) missing:", file=sys.stderr)
        for asset in missing:
            print(f"  - {asset.source}", file=sys.stderr)

    if args.check:
        print(f"{len(manifest) - len(missing)}/{len(manifest)} sources present.")
        return 1 if missing else 0

    args.out.mkdir(parents=True, exist_ok=True)

    total_src = total_out = 0
    written = 0
    for asset in manifest:
        if asset in missing:
            continue
        src_bytes, out_bytes = process(asset, args.src, args.out)
        total_src += src_bytes
        total_out += out_bytes
        written += 1

    saved = 100 * (1 - total_out / total_src) if total_src else 0
    print(
        f"{written} images: {total_src / 1e6:.1f} MB -> {total_out / 1e6:.1f} MB "
        f"({saved:.0f}% smaller)"
    )
    return 1 if missing else 0


if __name__ == "__main__":
    raise SystemExit(main())

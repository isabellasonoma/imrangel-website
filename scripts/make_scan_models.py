"""Convert wardrobe-robot scans into small GLBs for the portfolio's 3D viewer.

The source meshes are Scaniverse OBJs of 150-300k faces with an 8192px texture
atlas, 10-25 MB each before the texture. For the web each one is decimated
with UV-preserving quadric edge collapse, its atlas is resized to a 2048px
JPEG, and normals are dropped: scan lighting is baked into the texture, so the
viewer renders unlit and has no use for them.

Needs pymeshlab, trimesh, numpy and Pillow. Run it from anywhere:

    python scripts/make_scan_models.py --source ../wardrobe-robot

Output goes to public/models/wardrobe/, which is committed.
"""

from __future__ import annotations

import argparse
import io
import tempfile
from pathlib import Path

import numpy as np
import pymeshlab
import trimesh
from PIL import Image

OUT = Path(__file__).resolve().parents[1] / 'public' / 'models' / 'wardrobe'
TEXTURE_PX = 2048

G = 'data/garments'
# (output name, OBJ, texture, target faces). Textures are named explicitly
# because some mannequin_scan MTLs point at a stale main.jpeg.
MODELS = [
    ('polkajacket-scan', f'{G}/d0b5ac76-49f4-4167-beac-eb166ae4abef/mannequin_scan/polkajacket.obj',
     f'{G}/d0b5ac76-49f4-4167-beac-eb166ae4abef/mannequin_scan/polkajacket.jpg', 90_000),
    # Isolated cuts come from wardrobe-robot's automatic multi-view method
    # (apps/pipeline/isolate_auto.py): 12 text-prompted SAM views, a vote per
    # face and a graph cut.
    ('polkajacket-isolated', f'{G}/d0b5ac76-49f4-4167-beac-eb166ae4abef/isolated/polkajacket_sam_auto.obj',
     f'{G}/d0b5ac76-49f4-4167-beac-eb166ae4abef/isolated/polkajacket.jpg', 70_000),
    ('blueshirt-scan', f'{G}/dfb22ece-47e7-4d1a-ac02-6a8bc891920a/mannequin_scan/blueshirt.obj',
     f'{G}/dfb22ece-47e7-4d1a-ac02-6a8bc891920a/mannequin_scan/blueshirt.jpg', 90_000),
    ('blueshirt-isolated', f'{G}/dfb22ece-47e7-4d1a-ac02-6a8bc891920a/isolated/blueshirt_sam_auto.obj',
     f'{G}/dfb22ece-47e7-4d1a-ac02-6a8bc891920a/mannequin_scan/blueshirt.jpg', 70_000),
    ('greenshirt-scan', f'{G}/8e874d90-7986-4a85-a3b7-db23e4f85aae/mannequin_scan/greenshirt.obj',
     f'{G}/8e874d90-7986-4a85-a3b7-db23e4f85aae/mannequin_scan/greenshirt.jpg', 90_000),
    ('greenshirt-isolated', f'{G}/8e874d90-7986-4a85-a3b7-db23e4f85aae/isolated/greenshirt_sam_auto.obj',
     f'{G}/8e874d90-7986-4a85-a3b7-db23e4f85aae/isolated/greenshirt.jpg', 70_000),
    ('huipil-flat', f'{G}/9cfeb861-2d3e-47e1-bbee-c6470919c041/scan/Scaniverse_2026_06_23_190643.obj',
     f'{G}/9cfeb861-2d3e-47e1-bbee-c6470919c041/scan/Scaniverse_2026_06_23_190643.jpg', 70_000),
]


def decimate(obj: Path, target_faces: int, workdir: Path) -> Path:
    ms = pymeshlab.MeshSet()
    ms.load_new_mesh(str(obj))
    faces = ms.current_mesh().face_number()
    if faces > target_faces:
        ms.meshing_decimation_quadric_edge_collapse_with_texture(
            targetfacenum=target_faces,
            qualitythr=0.5,
            preserveboundary=True,
            planarquadric=True,
        )
    out = workdir / f'{obj.stem}_dec.obj'
    ms.save_current_mesh(str(out), save_textures=False, save_wedge_texcoord=True)
    print(f'  {faces:,} -> {ms.current_mesh().face_number():,} faces')
    return out


def to_glb(obj: Path, texture: Path, dest: Path) -> None:
    mesh = trimesh.load(obj, force='mesh', process=False)
    uv = getattr(mesh.visual, 'uv', None)
    if uv is None:
        raise SystemExit(f'{obj} lost its UVs during decimation')

    # Centre on the origin; the viewer frames by bounding box.
    mesh.apply_translation(-mesh.bounds.mean(axis=0))

    img = Image.open(texture).convert('RGB')
    img.thumbnail((TEXTURE_PX, TEXTURE_PX), Image.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, 'JPEG', quality=82, optimize=True)
    jpeg = Image.open(io.BytesIO(buf.getvalue()))  # keeps format='JPEG' for the exporter

    material = trimesh.visual.material.PBRMaterial(
        baseColorTexture=jpeg, metallicFactor=0.0, roughnessFactor=1.0
    )
    mesh.visual = trimesh.visual.TextureVisuals(uv=np.asarray(uv), material=material)
    dest.write_bytes(trimesh.exchange.gltf.export_glb(mesh, include_normals=False))
    print(f'  {dest.name}: {dest.stat().st_size / 1e6:.1f} MB')


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--source', type=Path, required=True, help='wardrobe-robot checkout')
    parser.add_argument('--only', nargs='*', help='rebuild just these output names')
    args = parser.parse_args()

    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for name, obj, texture, target in MODELS:
            if args.only and name not in args.only:
                continue
            print(name)
            dec = decimate(args.source / obj, target, Path(tmp))
            to_glb(dec, args.source / texture, OUT / f'{name}.glb')


if __name__ == '__main__':
    main()

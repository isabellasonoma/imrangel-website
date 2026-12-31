#!/usr/bin/env python3
"""Make the files behind the portfolio's sailing scene, in public/models/sail.

    python scripts/make_ocean_scene.py race <recording.json>   # race.json: a race streamed by autonomous-sail
    python scripts/make_ocean_scene.py boat <meshes folder>    # boat.glb: the meshes norlin.py writes
    python scripts/make_ocean_scene.py film                    # ocean.webm and ocean.jpg, from the two above

The recording is {"facts": the dashboard's /setup, "rows": [{"t", "race", "boats"}, ...]}.
The film's shots are listed in src/lib/ocean/film.js. Needs Chrome and Pillow, like make_turntable.py.
"""

from __future__ import annotations

import io
import json
import re
import struct
import sys
from array import array
from pathlib import Path

from PIL import Image

from make_turntable import ROOT, film, write_webm

OUT = ROOT / "public" / "models" / "sail"
STEP = 0.1  # s between stored states
PARTS = ["hull", "deck", "cockpit", "keel", "rudder", "mast", "rigging", "boom", "jibboom", "mainsail", "jib", "camera"]


def make_race(recording: Path) -> None:
    data = json.loads(recording.read_text())
    rows = [r for r in data["rows"] if r["race"] > 0]
    facts, start, end = data["facts"], rows[0]["t"], rows[-1]["t"]

    boats = []
    for k in range(len(facts["boats"])):
        states, before = [], None
        for r in rows:
            b = r["boats"][k]
            q = b["q"]
            if before and sum(x * y for x, y in zip(q, before)) < 0:  # the same attitude, by the shorter way
                q = [-x for x in q]
            before = q
            states.append([*b["p"], *q, b["v"][0], b["set"][0], b["set"][2], b["jib"], *b["apparent"][:2]])
        resampled, i = [], 0
        for n in range(int((end - start) / STEP) + 1):
            t = start + n * STEP
            while i < len(rows) - 2 and rows[i + 1]["t"] < t:
                i += 1
            u = (t - rows[i]["t"]) / (rows[i + 1]["t"] - rows[i]["t"])
            resampled.append([round(1000 * (a + (b - a) * u)) for a, b in zip(states[i], states[i + 1])])
        boats.append([[c[0], *(b - a for a, b in zip(c, c[1:]))] for c in map(list, zip(*resampled))])

    text = json.dumps({
        "facts": {**{k: facts[k] for k in ("marks", "finish", "sea", "wind")},
                  "boats": [{"name": b["name"], "helm": b["helm"]} for b in facts["boats"]]},
        "start": start, "step": STEP, "boats": boats,
    }, separators=(",", ":"))
    write("race.json", text.encode())


def make_boat(folder: Path) -> None:
    """One GLB, one named mesh per part: positions, normals and texture coordinates share an index already."""
    blob, views, accessors, meshes = bytearray(), [], [], []

    def add(values: array, kind: str, component: int, target: int, bounds: dict | None = None) -> int:
        blob.extend(b"\0" * (-len(blob) % 4))
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(values) * values.itemsize, "target": target})
        blob.extend(values.tobytes())
        width = {"VEC3": 3, "VEC2": 2, "SCALAR": 1}[kind]
        accessors.append({"bufferView": len(views) - 1, "componentType": component, "count": len(values) // width, "type": kind, **(bounds or {})})
        return len(accessors) - 1

    for name in PARTS:
        read = {"v": array("f"), "vn": array("f"), "vt": array("f")}
        index = array("H")
        for line in (folder / f"{name}.obj").read_text().splitlines():
            head, *rest = line.split() or [""]
            if head == "f":
                index.extend(int(re.match(r"\d+", c)[0]) - 1 for c in rest)
            elif head in read:
                read[head].extend(map(float, rest))
        axes = [read["v"][i::3] for i in range(3)]
        meshes.append({"name": name, "primitives": [{
            "attributes": {
                "POSITION": add(read["v"], "VEC3", 5126, 34962, {"min": [min(a) for a in axes], "max": [max(a) for a in axes]}),
                "NORMAL": add(read["vn"], "VEC3", 5126, 34962),
                "TEXCOORD_0": add(read["vt"], "VEC2", 5126, 34962),
            },
            "indices": add(index, "SCALAR", 5123, 34963),
        }]})
    blob.extend(b"\0" * (-len(blob) % 4))
    head = json.dumps({
        "asset": {"version": "2.0", "generator": "make_ocean_scene.py"}, "scene": 0,
        "scenes": [{"nodes": list(range(len(PARTS)))}],
        "nodes": [{"name": n, "mesh": i} for i, n in enumerate(PARTS)],
        "meshes": meshes, "accessors": accessors, "bufferViews": views, "buffers": [{"byteLength": len(blob)}],
    }, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    write("boat.glb", struct.pack("<III", 0x46546C67, 2, 28 + len(head) + len(blob))
          + struct.pack("<II", len(head), 0x4E4F534A) + head + struct.pack("<II", len(blob), 0x004E4942) + blob)


def make_film(width: int = 1280, height: int = 720, fps: int = 30, bitrate: int = 2_200_000) -> None:
    chunks, poster = film("ocean.html", {"width": width, "height": height, "fps": fps, "bitrate": bitrate}, gpu=True)
    write_webm(OUT / "ocean.webm", chunks, width, height, len(chunks) * 1000 / fps)
    print(f"ocean.webm  {(OUT / 'ocean.webm').stat().st_size / 1e6:.2f} MB, {len(chunks)} frames")
    still = io.BytesIO()
    Image.open(io.BytesIO(poster)).convert("RGB").save(still, "JPEG", quality=85, optimize=True, progressive=True)
    write("ocean.jpg", still.getvalue())


def write(name: str, data: bytes) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / name).write_bytes(data)
    print(f"{name}  {len(data) / 1e3:.0f} KB")


if __name__ == "__main__":
    match sys.argv[1:]:
        case ["race", path]:
            make_race(Path(path))
        case ["boat", path]:
            make_boat(Path(path))
        case ["film"]:
            make_film()
        case _:
            sys.exit(__doc__)

#!/usr/bin/env python3
"""Render a looping turntable video of one scan model, for a case study's lead.

Serves scripts/turntable.html to headless Chrome, which draws the GLB exactly
as the site's 3D viewer does, turns once around it and encodes the frames to
VP9 with WebCodecs. This script writes the chunks into a WebM that loops
seamlessly, plus a JPEG poster of the first frame, beside the model in public/.

The page swaps the video for the live model on click, starting from the angle
the video had reached, so the camera's path in both must match:
turntable.html mirrors src/lib/scan-viewer.ts.

Needs Chrome and Pillow; nothing else (no FFmpeg).

    python scripts/make_turntable.py polkajacket-isolated
"""

from __future__ import annotations

import argparse
import io
import shutil
import struct
import subprocess
import sys
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlencode

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / "public" / "models" / "wardrobe"
CHROME = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    "google-chrome",
    "chromium",
]


# --- A minimal WebM writer: one VP9 track, one cluster, cues for the start. ---

def _size(n: int) -> bytes:
    """EBML variable-length size, always 8 bytes: simple and always valid."""
    return bytes([0x01]) + n.to_bytes(7, "big")


def _el(element_id: int, payload: bytes) -> bytes:
    return element_id.to_bytes((element_id.bit_length() + 7) // 8, "big") + _size(len(payload)) + payload


def _uint(element_id: int, value: int) -> bytes:
    return _el(element_id, value.to_bytes(max(1, (value.bit_length() + 7) // 8), "big"))


def write_webm(path: Path, chunks: list[tuple[int, bool, bytes]], width: int, height: int,
               duration_ms: float) -> None:
    """`chunks` are (timestamp in µs, keyframe, VP9 data), in order."""
    header = _el(0x1A45DFA3, b"".join([
        _uint(0x4286, 1), _uint(0x42F7, 1), _uint(0x42F2, 4), _uint(0x42F3, 8),
        _el(0x4282, b"webm"), _uint(0x4287, 4), _uint(0x4285, 2),
    ]))
    info = _el(0x1549A966, b"".join([
        _uint(0x2AD7B1, 1_000_000),  # timestamps in ms
        _el(0x4D80, b"make_turntable.py"),
        _el(0x5741, b"make_turntable.py"),
        _el(0x4489, struct.pack(">d", duration_ms)),
    ]))
    tracks = _el(0x1654AE6B, _el(0xAE, b"".join([
        _uint(0xD7, 1), _uint(0x73C5, 1), _uint(0x83, 1), _uint(0x9C, 0),
        _el(0x86, b"V_VP9"),
        _el(0xE0, _uint(0xB0, width) + _uint(0xBA, height)),
    ])))
    blocks = b"".join(
        _el(0xA3, bytes([0x81]) + struct.pack(">h", round(ts / 1000)) + bytes([0x80 if key else 0]) + data)
        for ts, key, data in chunks
    )
    cluster = _el(0x1F43B675, _uint(0xE7, 0) + blocks)
    cues = _el(0x1C53BB6B, _el(0xBB, _uint(0xB3, 0) + _el(0xB7, _uint(0xF7, 1) + _uint(0xF1, len(info) + len(tracks)))))
    path.write_bytes(header + _el(0x18538067, info + tracks + cluster + cues))


def find_chrome() -> str:
    for candidate in CHROME:
        if Path(candidate).exists() or shutil.which(candidate):
            return candidate
    sys.exit("Chrome not found")


def film(page: str, query: dict[str, object], gpu: bool = False) -> tuple[list[tuple[int, bool, bytes]], bytes]:
    """Run a page of scripts/ in headless Chrome and collect the VP9 chunks and PNG poster it posts back."""
    chunks: dict[int, tuple[int, bool, bytes]] = {}
    poster: list[bytes] = []
    errors: list[str] = []
    done = threading.Event()

    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def do_POST(self):
            body = self.rfile.read(int(self.headers.get("Content-Length", 0)))
            parts = self.path.strip("/").split("/")
            if parts[0] == "chunk":
                chunks[int(parts[1])] = (int(parts[2]), parts[3] == "1", body)
            elif parts[0] == "poster":
                poster.append(body)
            elif parts[0] == "error":
                errors.append(body.decode())
                done.set()
            elif parts[0] == "done":
                done.set()
            self.send_response(204)
            self.end_headers()

    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_address[1]}/scripts/{page}?{urlencode(query)}"
    software = [] if gpu else ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"]

    # Chrome can still be letting go of its profile when it is told to stop.
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
        chrome = subprocess.Popen(
            [find_chrome(), "--headless=new", *software, f"--user-data-dir={profile}", url],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        try:
            if not done.wait(timeout=600):
                sys.exit(f"timed out with {len(chunks)} chunks")
        finally:
            chrome.kill()
            chrome.wait()
            server.shutdown()
    if errors:
        sys.exit(f"rendering failed: {errors[0]}")
    return [chunks[i] for i in sorted(chunks)], poster[0]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("model", help="GLB name in public/models/wardrobe, without .glb")
    parser.add_argument("--seconds", type=float, default=12, help="one full turn")
    parser.add_argument("--fps", type=int, default=24)
    parser.add_argument("--width", type=int, default=960)
    parser.add_argument("--height", type=int, default=720)
    parser.add_argument("--bitrate", type=int, default=700_000, help="bits per second")
    args = parser.parse_args()

    frames = round(args.seconds * args.fps)
    ordered, poster = film("turntable.html", {
        "model": f"/public/models/wardrobe/{args.model}.glb", "frames": frames, "fps": args.fps,
        "width": args.width, "height": args.height, "bitrate": args.bitrate,
    })

    video = MODELS / f"{args.model}-turntable.webm"
    write_webm(video, ordered, args.width, args.height, frames * 1000 / args.fps)

    still = MODELS / f"{args.model}-turntable.jpg"
    Image.open(io.BytesIO(poster)).convert("RGB").save(still, quality=85, optimize=True, progressive=True)
    print(f"{video.relative_to(ROOT)}  {video.stat().st_size / 1e6:.2f} MB, {len(ordered)} frames")
    print(f"{still.relative_to(ROOT)}  {still.stat().st_size / 1e3:.0f} KB")


if __name__ == "__main__":
    main()

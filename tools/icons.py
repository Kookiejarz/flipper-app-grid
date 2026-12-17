#!/usr/bin/env python3
"""Checks App Grid's built-in icons and draws their previews. No dependencies.

    python3 tools/icons.py           check every app/icons/*.png
    python3 tools/icons.py --write   also redraw docs/icons/*.png and the table in app/icons/README.md

An icon is a 10 x 10 PNG with only black and white pixels: black is lit on the
Flipper's screen, white (or transparent) is off. It is the same format as an app's
own `fap_icon`, so an icon drawn here can also go straight into that app.
"""

import struct
import sys
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ICONS = ROOT / "app" / "icons"
PREVIEWS = ROOT / "docs" / "icons"
README = ICONS / "README.md"
SIZE = 10
SCALE = 8
LCD_OFF = (255, 140, 41)  # Flipper Zero screen colours
LCD_ON = (20, 12, 0)
BEGIN, END = "<!-- icons:begin -->", "<!-- icons:end -->"


def read_png(path: Path):
    """Returns (width, height, rows of RGBA tuples) for a non-interlaced PNG."""
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("not a PNG file")
    at, chunks, palette, alpha = 8, [], [], b""
    width = height = depth = kind = None
    while at < len(data):
        n, tag = struct.unpack(">I4s", data[at : at + 8])
        body = data[at + 8 : at + 8 + n]
        at += 12 + n
        if tag == b"IHDR":
            width, height, depth, kind, _, _, interlace = struct.unpack(">IIBBBBB", body)
            if interlace:
                raise ValueError("interlaced PNGs are not supported; save it without interlacing")
        elif tag == b"PLTE":
            palette = [tuple(body[i : i + 3]) for i in range(0, len(body), 3)]
        elif tag == b"tRNS":
            alpha = body
        elif tag == b"IDAT":
            chunks.append(body)
    channels = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}[kind]
    if depth not in (1, 2, 4, 8):
        raise ValueError(f"{depth}-bit channels are not supported")
    bits = depth * channels
    stride = (width * bits + 7) // 8
    step = max(1, bits // 8)
    raw = zlib.decompress(b"".join(chunks))
    rows, prev = [], bytearray(stride)
    for y in range(height):
        f, line = raw[y * (stride + 1)], bytearray(raw[y * (stride + 1) + 1 : (y + 1) * (stride + 1)])
        for i in range(stride):
            a = line[i - step] if i >= step else 0
            b, c = prev[i], prev[i - step] if i >= step else 0
            if f == 1:
                line[i] = (line[i] + a) & 255
            elif f == 2:
                line[i] = (line[i] + b) & 255
            elif f == 3:
                line[i] = (line[i] + (a + b) // 2) & 255
            elif f == 4:
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                line[i] = (line[i] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        prev = line
        values = []
        for x in range(width * channels):
            if depth == 8:
                values.append(line[x])
            else:
                byte = line[x * depth // 8]
                shift = 8 - depth - (x * depth % 8)
                values.append(byte >> shift & ((1 << depth) - 1))
        top = (1 << depth) - 1
        row = []
        for x in range(width):
            v = values[x * channels : (x + 1) * channels]
            if kind == 3:
                r, g, b_ = palette[v[0]]
                row.append((r, g, b_, alpha[v[0]] if v[0] < len(alpha) else 255))
            elif kind in (0, 4):
                gray = v[0] * 255 // top
                row.append((gray, gray, gray, v[1] * 255 // top if kind == 4 else 255))
            else:
                row.append((*(c * 255 // top for c in v[:3]), v[3] * 255 // top if kind == 6 else 255))
        rows.append(row)
    return width, height, rows


def lit_pixels(path: Path):
    """10 rows of 10 booleans (True = lit), or raises ValueError saying what is wrong."""
    width, height, rows = read_png(path)
    if (width, height) != (SIZE, SIZE):
        raise ValueError(f"is {width} x {height}; icons are {SIZE} x {SIZE}")
    out = []
    for y, row in enumerate(rows):
        line = []
        for x, (r, g, b, a) in enumerate(row):
            if a == 0 or (r, g, b) == (255, 255, 255):
                line.append(False)
            elif (r, g, b) == (0, 0, 0) and a == 255:
                line.append(True)
            else:
                raise ValueError(f"pixel ({x}, {y}) is neither black nor white: {(r, g, b, a)}")
        out.append(line)
    return out


def write_png(path: Path, rows):
    """Writes rows of RGB tuples as an 8-bit RGB PNG."""
    height, width = len(rows), len(rows[0])
    raw = b"".join(b"\0" + bytes(c for px in row for c in px) for row in rows)

    def chunk(tag, body):
        return struct.pack(">I", len(body)) + tag + body + struct.pack(">I", zlib.crc32(tag + body))

    path.write_bytes(
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


def preview(lit):
    """The icon enlarged on a Flipper screen, with a one-pixel border of screen around it."""
    side = (SIZE + 2) * SCALE
    rows = []
    for y in range(side):
        row = []
        for x in range(side):
            ix, iy = x // SCALE - 1, y // SCALE - 1
            on = 0 <= ix < SIZE and 0 <= iy < SIZE and lit[iy][ix]
            row.append(LCD_ON if on else LCD_OFF)
        rows.append(row)
    return rows


def main():
    write = "--write" in sys.argv[1:]
    paths = sorted(ICONS.glob("*.png"))
    problems, icons = [], {}
    for path in paths:
        if not path.stem.replace("_", "").isalnum() or not path.stem.islower():
            problems.append(f"{path.name}: use lower-case letters, digits and underscores, like the app's id")
            continue
        try:
            icons[path.stem] = lit_pixels(path)
        except ValueError as e:
            problems.append(f"{path.name}: {e}")
    for problem in problems:
        print(problem, file=sys.stderr)
    if problems:
        sys.exit(1)
    print(f"{len(icons)} icons, all {SIZE} x {SIZE} in black and white")

    if write:
        PREVIEWS.mkdir(parents=True, exist_ok=True)
        for old in PREVIEWS.glob("*.png"):
            if old.stem not in icons:
                old.unlink()
        for name, lit in icons.items():
            write_png(PREVIEWS / f"{name}.png", preview(lit))
        cells = [f'<img src="../../docs/icons/{n}.png" width="96" alt="{n}"><br><code>{n}</code>' for n in icons]
        per_row = 4
        table = ["<table>"]
        for i in range(0, len(cells), per_row):
            table.append("<tr>" + "".join(f'<td align="center">{c}</td>' for c in cells[i : i + per_row]) + "</tr>")
        table.append("</table>")
        text = README.read_text()
        head, rest = text.split(BEGIN, 1)
        _, tail = rest.split(END, 1)
        README.write_text(head + BEGIN + "\n" + "\n".join(table) + "\n" + END + tail)
        print(f"wrote {len(icons)} previews and the table in {README.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

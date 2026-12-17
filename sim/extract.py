"""Reads name and icon out of every .fap under an apps folder and writes them as C data
for the desktop preview. Usage: extract.py <apps-folder> <out.h>"""

import struct
import sys
from pathlib import Path

import heatshrink2


def manifest(fap: bytes):
    """Finds the .fapmeta section of the ELF and decodes the V1 manifest in it."""
    shoff, = struct.unpack_from("<I", fap, 0x20)
    shentsize, shnum, shstrndx = struct.unpack_from("<HHH", fap, 0x2E)
    sections = [struct.unpack_from("<IIIIIIIIII", fap, shoff + i * shentsize) for i in range(shnum)]
    names = sections[shstrndx]
    for name, _, _, _, offset, size, *_ in sections:
        label = fap[names[4] + name : fap.index(b"\0", names[4] + name)]
        if label == b".fapmeta":
            data = fap[offset : offset + size]
            app_name = data[20:52].split(b"\0")[0].decode(errors="replace")
            icon = data[53:85] if data[52] else None
            return app_name, icon
    return None


def pixels(icon):
    """Firmware icon encoding -> 20 raw bytes (10 rows of 2)."""
    if icon is None:
        return bytes(20)
    if icon[0]:
        size, = struct.unpack_from("<H", icon, 2)
        return heatshrink2.decompress(icon[4 : 4 + size], window_sz2=8, lookahead_sz2=4)[:20].ljust(20, b"\0")
    return icon[1:21]


def main():
    apps, out = Path(sys.argv[1]), Path(sys.argv[2])
    groups, items = [], []
    for folder in sorted(p for p in apps.iterdir() if p.is_dir() and not p.name.startswith(".")):
        found = []
        for fap in sorted(folder.glob("*.fap")):
            if fap.name.startswith("."):
                continue
            meta = manifest(fap.read_bytes())
            if meta:
                found.append((meta[0], f"{folder.name}/{fap.name}", pixels(meta[1])))
        if found:
            groups.append(folder.name)
            items += [(name, file, icon, len(groups) - 1) for name, file, icon in sorted(found, key=lambda f: f[0].lower())]
    with out.open("w") as f:
        f.write(f"static const char* const preview_groups[] = {{{', '.join(chr(34) + g + chr(34) for g in groups)}}};\n")
        f.write("static const GridItem preview_items[] = {\n")
        for name, file, icon, group in items:
            f.write(f'    {{"{name[:23]}", "{file[:47]}", {{{", ".join(str(b) for b in icon)}}}, {group}, 0}},\n')
        f.write("};\n")
    print(f"{len(items)} apps in {len(groups)} folders: {groups}")


if __name__ == "__main__":
    main()

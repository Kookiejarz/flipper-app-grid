#!/bin/bash
# Builds the desktop preview, sanitised, and draws every screen into build/preview.png.
# Needs ../radio_fishing for the canvas and the firmware's u8g2 (U8G2=... to override).
set -e
HERE=$(cd "$(dirname "$0")" && pwd); RF="$HERE/../../radio_fishing/sim"; OUT="$HERE/../build"
U8=${U8G2:-$HERE/../../unleashed-firmware/lib/u8g2}
mkdir -p "$OUT/u8" "$OUT/frames"
(cd "$OUT/u8" && cc -O1 -w -c "$U8"/u8g2_{box,buffer,circle,d_memory,font,fonts,hvline,intersection,line,ll_hvline,setup}.c "$U8"/u8x8_{8x8,byte,cad,display,gpio,setup}.c -I "$U8")
# SIM_FLAGS=-DGRID_MORE_LAYOUTS=1 builds the layouts that are not released yet as well
cc -std=gnu11 -O1 -g -Wall -Wextra -Werror ${SIM_FLAGS:-} -Wno-missing-field-initializers -fsanitize=address,undefined -fno-sanitize-recover=undefined \
    -I "$RF/include" -I "$RF" -I "$U8" "$HERE/main.c" "$HERE/../app/grid.c" "$RF/canvas_sim.c" "$RF/u8g2_stubs.c" "$OUT"/u8/*.o -o "$OUT/preview"
rm -f "$OUT"/frames/*.pgm
"$OUT/preview" "$OUT/frames"
PYTHONPATH="$RF" "${PYTHON:-$HOME/.ufbt/toolchain/current/bin/python3}" -c "import sys; from pathlib import Path; from sheet import sheet; sheet(sorted(Path(sys.argv[1]).glob('*.pgm')), 4, Path(sys.argv[2]))" "$OUT/frames" "$OUT/preview.png"

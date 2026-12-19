"""Draw the README's speed charts and scan figures as SVG, light and dark, in English and Chinese.

    python3 tools/speed_charts.py

The times are microseconds to draw one screen on a Flipper Zero running Unleashed,
40 frames per layout, from two runs of a timing build of 2.0: once with icons drawn
dot by dot as 1.6 drew them, once written straight into the screen buffer.
"""
from pathlib import Path

DOCS = Path(__file__).resolve().parent.parent / 'docs'

# layout: (1.6 runs, 2.0 runs), microseconds per frame
RUNS = {
    'Compact': ((10768, 10763), (5458, 5456)),
    'Icons': ((5284, 5286), (3788, 3787)),
    'Shelf': ((4869, 4868), (4005, 4281)),
    'Cover': ((3281, 3281), (2867, 2867)),
    'List': ((6398, 6397), (5818, 5814)),
}

# Scanning, measured the same way with 110 apps on the card: loading the saved index took
# 16-17 ms, the check against the card 116-132 ms, and a first scan with no index
# 1.25 s (116 ms check, 1039 ms reading every app, 90 ms saving).

THEMES = {
    'light': dict(surface='#ffffff', text='#191919', muted='#666666', grid='#e4e4e0',
                  old='#9e9e9a', new='#f47230'),
    'dark': dict(surface='#0d1117', text='#efefef', muted='#9c9c9c', grid='#2a2f37',
                 old='#6e6e6a', new='#e76624'),
}

TEXT = {
    'en': dict(
        speed_title='Time to draw one screen',
        speed_sub='Milliseconds on a Flipper Zero running Unleashed. Shorter is faster.',
        saved_title='Time saved by 2.0',
        saved_sub='Share of each screen’s drawing time that 2.0 no longer spends.',
        ms='ms', old='1.6', new='2.0',
        scan_title='Scanning your apps', scan_sub='With 110 apps on the SD card.',
        tiles=[('17 ms', 'to show the grid', 'from the saved index'),
               ('0.12 s', 'to check the card', 'in the background, as you browse'),
               ('1.25 s', 'for the first scan', 'reading all 110 apps')]),
    'zh': dict(
        speed_title='绘制一屏所需时间',
        speed_sub='在运行 Unleashed 的 Flipper Zero 上测得，单位毫秒，越短越快。',
        saved_title='2.0 节省的绘制时间',
        saved_sub='每种布局绘制一屏时，2.0 省下的时间占比。',
        ms='毫秒', old='1.6', new='2.0',
        scan_title='扫描应用', scan_sub='SD 卡上有 110 个应用时。',
        tiles=[('17 ms', '显示应用网格', '读取上次保存的索引'),
               ('0.12 s', '检查 SD 卡', '在后台进行，不影响浏览'),
               ('1.25 s', '首次扫描', '读取全部 110 个应用')]),
}

FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Noto Sans CJK SC', Helvetica, Arial, sans-serif"
W, LEFT, RIGHT = 720, 96, 84  # label column on the left, room for value labels on the right


def mean(xs):
    return sum(xs) / len(xs)


def bar(x, y, w, h, color, r=4):
    """A bar anchored on the baseline at x, with only its data end rounded."""
    r = min(r, w, h / 2)
    return (f'<path d="M{x:.1f} {y:.1f}h{w - r:.1f}a{r} {r} 0 0 1 {r} {r}v{h - 2 * r:.1f}'
            f'a{r} {r} 0 0 1 -{r} {r}h-{w - r:.1f}z" fill="{color}"/>')


def head(t, height, title, sub):
    return [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{height}" viewBox="0 0 {W} {height}" '
            f'font-family="{FONT}" role="img" aria-label="{title}">',
            f'<rect width="{W}" height="{height}" rx="10" fill="{t["surface"]}"/>',
            f'<text x="24" y="38" font-size="18" font-weight="600" fill="{t["text"]}">{title}</text>',
            f'<text x="24" y="60" font-size="13" fill="{t["muted"]}">{sub}</text>']


def grid(t, top, bottom, ticks, scale, unit):
    out = []
    for v in ticks:
        x = LEFT + v * scale
        out.append(f'<line x1="{x:.1f}" y1="{top}" x2="{x:.1f}" y2="{bottom}" stroke="{t["grid"]}" stroke-width="1"/>')
        out.append(f'<text x="{x:.1f}" y="{bottom + 16}" font-size="11.5" text-anchor="middle" fill="{t["muted"]}">{v}{unit}</text>')
    return out


def speed(t, s):
    rows = list(RUNS.items())
    top, pitch, bh = 104, 46, 15
    height = top + len(rows) * pitch + 30
    scale = (W - LEFT - RIGHT) / 12  # 0 to 12 ms
    out = head(t, height, s['speed_title'], s['speed_sub'])
    # legend: two series, above the plot
    for i, (key, label) in enumerate([('old', s['old']), ('new', s['new'])]):
        x = 24 + i * 70
        out.append(f'<rect x="{x}" y="76" width="12" height="12" rx="3" fill="{t[key]}"/>')
        out.append(f'<text x="{x + 18}" y="86.5" font-size="12.5" fill="{t["text"]}">{label}</text>')
    out += grid(t, top - 8, top + len(rows) * pitch - 6, range(0, 13, 2), scale, '')
    out.append(f'<text x="{W - RIGHT + 8}" y="{top + len(rows) * pitch + 10}" font-size="11.5" fill="{t["muted"]}">{s["ms"]}</text>')
    for i, (name, (old, new)) in enumerate(rows):
        y = top + i * pitch
        out.append(f'<text x="{LEFT - 12}" y="{y + bh + 5}" font-size="13.5" font-weight="500" text-anchor="end" fill="{t["text"]}">{name}</text>')
        for j, (key, runs) in enumerate([('old', old), ('new', new)]):
            ms = mean(runs) / 1000
            by = y + j * (bh + 2)  # a 2px surface gap between the pair
            out.append(bar(LEFT, by, ms * scale, bh, t[key]))
            out.append(f'<text x="{LEFT + ms * scale + 6:.1f}" y="{by + bh - 3.5}" font-size="12" fill="{t["muted"]}">{ms:.1f}</text>')
    out.append('</svg>')
    return '\n'.join(out) + '\n'


def saved(t, s):
    rows = [(name, 1 - mean(new) / mean(old)) for name, (old, new) in RUNS.items()]
    top, pitch, bh = 86, 34, 16
    height = top + len(rows) * pitch + 28
    scale = (W - LEFT - RIGHT) / 0.5  # 0 to 50%
    out = head(t, height, s['saved_title'], s['saved_sub'])
    out += grid(t, top - 8, top + len(rows) * pitch - 10, [0, 10, 20, 30, 40, 50], scale / 100, '%')
    for i, (name, share) in enumerate(rows):
        y = top + i * pitch
        out.append(f'<text x="{LEFT - 12}" y="{y + bh - 3}" font-size="13.5" font-weight="500" text-anchor="end" fill="{t["text"]}">{name}</text>')
        out.append(bar(LEFT, y, share * scale, bh, t['new']))
        out.append(f'<text x="{LEFT + share * scale + 6:.1f}" y="{y + bh - 3.5}" font-size="12" fill="{t["muted"]}">{share * 100:.0f}%</text>')
    out.append('</svg>')
    return '\n'.join(out) + '\n'


def scan(t, s):
    """Three figures side by side, not a chart: they span two orders of magnitude."""
    height, top, gap = 196, 80, 12
    w = (W - 48 - 2 * gap) / 3
    out = head(t, height, s['scan_title'], s['scan_sub'])
    for i, (figure, what, how) in enumerate(s['tiles']):
        x = 24 + i * (w + gap)
        out.append(f'<rect x="{x:.1f}" y="{top}" width="{w:.1f}" height="92" rx="8" fill="none" stroke="{t["grid"]}" stroke-width="1.5"/>')
        out.append(f'<rect x="{x + 16:.1f}" y="{top + 18}" width="4" height="30" rx="2" fill="{t["new"]}"/>')
        out.append(f'<text x="{x + 30:.1f}" y="{top + 44}" font-size="28" font-weight="600" fill="{t["text"]}">{figure}</text>')
        out.append(f'<text x="{x + 16:.1f}" y="{top + 68}" font-size="13.5" font-weight="500" fill="{t["text"]}">{what}</text>')
        out.append(f'<text x="{x + 16:.1f}" y="{top + 84}" font-size="12" fill="{t["muted"]}">{how}</text>')
    out.append('</svg>')
    return '\n'.join(out) + '\n'


if __name__ == '__main__':
    for lang, s in TEXT.items():
        suffix = '' if lang == 'en' else '-zh'
        for mode, t in THEMES.items():
            (DOCS / f'speed{suffix}-{mode}.svg').write_text(speed(t, s), encoding='utf-8')
            (DOCS / f'saved{suffix}-{mode}.svg').write_text(saved(t, s), encoding='utf-8')
            (DOCS / f'scan{suffix}-{mode}.svg').write_text(scan(t, s), encoding='utf-8')
    for name, (old, new) in RUNS.items():
        print(f'{name:8} {mean(old) / 1000:5.1f} ms -> {mean(new) / 1000:4.1f} ms  saves {1 - mean(new) / mean(old):.0%}')

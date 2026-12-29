"""Build the static Netlify site using only the Python standard library."""

from pathlib import Path
from shutil import copyfile
from base64 import b64encode

ROOT = Path(__file__).resolve().parent


# Only wait for the data URLs and inline translation, never the 3D model.
FONT_BOOT = """<style>html.typesetting body{display:none}</style>
<script>
  (() => {
    const root = document.documentElement;
    const decoded = Promise.allSettled(Array.from(document.fonts, font => font.load()));
    const reveal = () => root.classList.remove('typesetting');
    window.showAppGrid = () => decoded.then(reveal);
    root.classList.add('typesetting');
    setTimeout(reveal, 500);
  })();
</script>"""


def inline_page(source):
    """Embed the fonts, initial language and first LCD frame of each layout."""
    html = (source / 'index.html').read_text(encoding='utf-8')
    css = (source / 'style.css').read_text(encoding='utf-8')
    for font in sorted((source / 'assets').glob('*.woff2')):
        path = font.relative_to(source).as_posix()
        data = b64encode(font.read_bytes()).decode('ascii')
        css = css.replace(f'url({path})', f'url(data:font/woff2;base64,{data})')
    if '.woff2' in css or 'font/woff2;base64,' not in css:
        raise ValueError('Check the local font paths in style.css')
    layouts = (source / 'layouts.js').read_text(encoding='utf-8')
    html = html.replace('<script src="layouts.js"></script>', f'<script>\n{layouts}\n</script>')
    # Keep first-time layout changes off the network, including on a cold cache.
    for frame in (source / 'assets').glob('ss[0-9]*.png'):
        path = frame.relative_to(source).as_posix()
        data = b64encode(frame.read_bytes()).decode('ascii')
        html = html.replace(path, f'data:image/png;base64,{data}')
    if 'assets/ss' in html:
        raise ValueError('Missing LCD frame in public/assets')
    locale = (source / 'locale.js').read_text(encoding='utf-8')
    html = html.replace('<link rel="stylesheet" href="style.css">', f'<style>\n{css}\n</style>\n{FONT_BOOT}')
    return html.replace('<script src="locale.js"></script>', f'<script>\n{locale}\nwindow.showAppGrid?.();\n</script>')


def build(source, dest):
    dest.mkdir(parents=True, exist_ok=True)
    (dest / 'index.html').write_text(inline_page(source), encoding='utf-8')
    for file in source.rglob('*'):
        if not file.is_file() or file.suffix == '.woff2' or file.name.startswith('.'):
            continue
        if file.parent == source and file.name in {'index.html', 'style.css', 'locale.js', 'layouts.js'}:
            continue
        target = dest / file.relative_to(source)
        target.parent.mkdir(parents=True, exist_ok=True)
        copyfile(file, target)


if __name__ == '__main__':
    build(ROOT / 'public', ROOT / 'dist')

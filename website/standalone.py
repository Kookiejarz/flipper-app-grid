"""Build the offline edition with Python 3.9 or newer. No external packages."""
from pathlib import Path
from base64 import b64encode
import sys

def encode(path):
    return b64encode(path.read_bytes()).decode('ascii')

def standalone(root):
    text=(root/'index.html').read_text(encoding='utf8')
    css=(root/'style.css').read_text(encoding='utf8')
    text=text.replace('<link rel="stylesheet" href="style.css">','<style>\n'+css+'\n</style>')
    mesh=encode(root/'assets/f7.mesh.gz')
    bundle='<script type="application/octet-stream" id="model-data">'+mesh+'</script>\n'
    for f in ['device.js','assets/pages.js','main.js']:
        text=text.replace(f'<script defer src="{f}"></script>', '')
        js=(root/f).read_text(encoding='utf8')
        assert '</script' not in js.lower()
        bundle+='<script>\n'+js+'\n</script>\n'
    text=text.replace('</body>',bundle+'</body>')
    formats={'.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.zip':'application/zip','.txt':'text/plain;charset=utf-8','.svg':'image/svg+xml'}
    for path in (root/'assets').iterdir():
        name='assets/'+path.name
        if path.suffix in formats and name in text:
            text=text.replace(name,'data:'+formats[path.suffix]+';base64,'+encode(path))
    return text

if __name__=='__main__':
    output=Path(sys.argv[1] if len(sys.argv)>1 else 'App-Grid-Website.html')
    output.write_text(standalone(Path(__file__).resolve().parent/'public'),encoding='utf8')
    print(output,output.stat().st_size,'bytes')

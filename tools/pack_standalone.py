"""Build a disk-openable preview from the same public inputs as the WebGL page."""
import base64
import json
import mimetypes
import re
import sys
from pathlib import Path

site = Path(__file__).resolve().parents[1] / 'site'
read = lambda path: (site / path).read_text(encoding='utf8')

def uri(path):
    mime = mimetypes.guess_type(path)[0] or 'application/octet-stream'
    data = base64.b64encode((site / path).read_bytes()).decode()
    return f'data:{mime};base64,{data}'

def module(match):
    names, path = match.groups()
    body = read(path).replace('export ', '')
    return f'const {{{names}}}=(()=>{{{body}\nreturn {{{names}}};}})();'

s = read('index.html')
s = re.sub(r"import \{([^}]+)\} from '\./([^']+)';", module, s)
s = re.sub(r' src="([^"]+\.js)"></script>', lambda m: '>'+read(m[1])+'</script>', s)
s = s.replace('</head>', '<style>'+read('journey.css')+'</style></head>')
s = re.sub(r"const sheet=document.createElement\('link'\).*", '', s)
for path in ['SourceSerif4.ttf','forming.mp3','jamestellation_serene.jpg',
             'jamestellation-laugh.mp3','jamestellation.mp4','jamestellation.webm']:
    if path in s:
        s = s.replace(path, uri(path))
assets = set(re.findall(r"fetch\('([^']+\.json)'\)", s))
for m in json.loads(read('openfield.json')):
    assets.update('voices/hugh/'+step['f'] for step in m['steps'] if step.get('f'))
for p in json.loads(read('glyphs/manifest.json'))['poems']:
    path = 'voices/hugh-poems/'+p['id']+'.mp3'
    if (site / path).is_file():
        assets.add(path)
# Current text is sampled from manifest lines. No binary glyphs are fetched.
bundle = json.dumps({path:uri(path) for path in sorted(assets)})
loader = 'const assets='+bundle+';const fetch=path=>window.fetch(assets[path]||path);'
s = s.replace('<script type="module">','<script type="module">'+loader)
reading = read('reading.html').replace("fetch('regions.json')","fetch('"+uri('regions.json')+"')")
s = s.replace("location.replace('reading.html')", 'showReading()')
s = s.replace(loader, loader+'function showReading(){document.open();document.write('+
              json.dumps(reading).replace('</',r'<\/')+');document.close()}')
out = Path(sys.argv[1] if len(sys.argv)>1 else 'cloud-of-electrons.html')
out.write_text(s, encoding='utf8')
print(out, out.stat().st_size)

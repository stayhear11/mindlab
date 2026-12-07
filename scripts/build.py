"""Build and validate the dependency-free static PWA."""
import hashlib
import json
from pathlib import Path
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
DIST = ROOT / 'dist'
version = json.loads((SITE / 'version.json').read_text(encoding='utf-8'))['version']
assert re.fullmatch(r'(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)', version), 'Invalid release version'
assert f'## [{version}]' in (ROOT / 'CHANGELOG.md').read_text(encoding='utf-8'), 'Missing changelog entry'
manifest = json.loads((SITE / 'manifest.webmanifest').read_text(encoding='utf-8'))
assert all(manifest[key] == './' for key in ('id', 'scope', 'start_url')), 'PWA path changed'
for item in manifest['icons']:
    data = (SITE / item['src']).read_bytes()
    w, h = map(int, item['sizes'].split('x'))
    assert data[:8] == b'\x89PNG\r\n\x1a\n' and int.from_bytes(data[16:20], 'big') == w and int.from_bytes(data[20:24], 'big') == h, 'Invalid icon dimensions'
for name in ('index.html', 'app.js', 'style.css', 'version.json', 'manifest.webmanifest'):
    assert (SITE / name).is_file(), f'Missing {name}'
if DIST.exists():
    shutil.rmtree(DIST)
shutil.copytree(SITE, DIST, ignore=shutil.ignore_patterns('.gitkeep'))
paths = sorted(p for p in DIST.rglob('*') if p.is_file())
template = (ROOT / 'scripts/sw.template.js').read_text(encoding='utf-8')
digest = hashlib.sha256(template.encode())
for path in paths:
    digest.update(path.relative_to(DIST).as_posix().encode() + b'\0')
    digest.update(hashlib.sha256(path.read_bytes()).digest())
build_id = f'{version}-{digest.hexdigest()[:16]}'
precache = ['./' + path.relative_to(DIST).as_posix() for path in paths]
(DIST / 'sw.js').write_text(template.replace('__BUILD_ID__', build_id).replace('__PRECACHE__', json.dumps(precache)), encoding='utf-8')
print(f'Validated and built MindLab {build_id}: {len(paths)} assets + service worker')

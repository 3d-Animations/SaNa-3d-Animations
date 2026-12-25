#!/usr/bin/env python3
# Run after changing any file:  python3 release.py        (next number: 0.01 -> 0.02)
#                          or:  python3 release.py 0.10   (a chosen number)
# It writes version.js, which tells installed apps what is new. Upload it with your changes.
import hashlib, html, json, os, re, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
try: old = re.search(r'version:"([\d.]+)"', open('version.js').read()).group(1)
except (OSError, AttributeError): old = '0.00'
new = sys.argv[1] if len(sys.argv) > 1 else '%.2f' % (float(old) + 0.01)
# the picture card WhatsApp shows for the link, listing the games in books.js
SITE = 'https://3d-animations.github.io/SaNa-3d-Animations/'
books = json.loads(re.search(r'self\.BOOKS\s*=\s*(\[.*\]);', open('books.js', encoding='utf-8').read(), re.S).group(1))
about = html.escape('Tap puppy \u2192 Open in browser \u2192 Install. Tap to play offline. Games: ' + ', '.join(g['name'] for g in books) + '.')
tags = [('name', 'description', about), ('property', 'og:type', 'website'), ('property', 'og:title', 'SaNa-3d-Animations'),
        ('property', 'og:description', about), ('property', 'og:url', SITE),
        ('property', 'og:image', SITE + 'assets/share-puppy.jpg'), ('property', 'og:image:width', '1024'),
        ('property', 'og:image:height', '1024'), ('name', 'twitter:card', 'summary_large_image')]
card = ''.join('<meta %s="%s" content="%s">\n' % t for t in tags)
page = open('index.html', encoding='utf-8').read()
page, found = re.subn(r'(<!-- share card:.*?-->\n).*?(<!-- /share card -->)', lambda m: m.group(1) + card + m.group(2), page, flags=re.S)
assert found == 1, 'share card markers missing in index.html'
open('index.html', 'w', encoding='utf-8', newline='').write(page)
skip = {'version.js', 'sw.js', 'release.py', 'README.md', 'AGENTS.md'}
files = []
for folder, dirs, names in os.walk('.'):
    dirs[:] = [d for d in dirs if not d.startswith('.')]
    for name in names:
        path = os.path.join(folder, name)[2:].replace(os.sep, '/')
        if name.startswith('.') or path in skip: continue
        data = open(path, 'rb').read()
        files.append([path, hashlib.sha256(data).hexdigest()[:12], len(data)])
open('version.js', 'w').write('// written by release.py\nself.APP = {version:"%s", files:%s};\n' % (new, json.dumps(sorted(files), separators=(',', ':'))))
print('V-' + new, len(files), 'files')

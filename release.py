#!/usr/bin/env python3
# Run after changing any file:  python3 release.py        (next number: 0.01 -> 0.02)
#                          or:  python3 release.py 0.10   (a chosen number)
# It writes version.js, which tells installed apps what is new. Upload it with your changes.
import hashlib, json, os, re, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
try: old = re.search(r'version:"([\d.]+)"', open('version.js').read()).group(1)
except (OSError, AttributeError): old = '0.00'
new = sys.argv[1] if len(sys.argv) > 1 else '%.2f' % (float(old) + 0.01)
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

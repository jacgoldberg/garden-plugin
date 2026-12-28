"""Puts garden3.css and garden3.js into one garden3.html, which garden_server.py serves."""
r = lambda f: open(f, encoding='utf-8').read()
s = r('garden3.src.html')
for a, b in [('<link rel="stylesheet" href="garden3.css">', '<style>\n' + r('garden3.css') + '</style>'), ('<script type="module" src="garden3.js"></script>', '<script type="module">\n' + r('garden3.js') + '</script>')]:
    assert a in s; s = s.replace(a, b)
open('garden3.html', 'w', encoding='utf-8').write(s)

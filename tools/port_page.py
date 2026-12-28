"""For maintainers: brings a newer page into the plugin.

The page is written in another garden folder that has more features than the plugin.
This copies garden3.js, garden3.css, garden3.src.html and build_garden3.py from there, takes those features out, and builds the page.
Every change to the page is listed below. If a newer page no longer matches one, this stops, says which, and writes nothing.

Run: python tools/port_page.py <folder with garden3.js>
Afterwards, run the tests and search the result for anything private.
"""
import re, subprocess, sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'plugins' / 'garden' / 'page'
JS = [  # (what it does, pattern, replacement)
    ('one garden, not two', r"^// Two gardens, one page\..*\nconst WHICH=.*?classList\.toggle\('work',WORK\);", 'const WORK=false; // one garden only'),
    ('no switching gardens', r"^const swap=\(\)=>\{.*$", 'const swap=()=>{};'),
    ('no links to notes', r"^const link=n=>.*\n", ''),
    ('no open-notes button', r";btn=WORK\?null:\['Open notes',.*?\)\]\}", '}'),
    ('nothing invisible to walk around', r"\[\.\.\.at\.mail,\.3,\.4\],\[\.\.\.at\.box,1\.85,\.4\],", ''),
    ('nor the signpost', r"\[\.\.\.at\.swap,\.2,\.15\],", ''),
    ('no mailbox', r"^ if\(!WORK\)\{const\[x,z\]=at\.mail;.*\n", ''),
    ('no mailbox flag', r"^ const flag=WORK\?.*$", ' const flag={};'),
    ('no signpost', r"^ // The signpost by the gate.*\n", ''),
    ('no signpost drawing', r"const drawSwap=\(\)=>\{const hot=", 'const drawSwap=()=>{return false;const hot='),
    ('no flower box', r"^ // Flower box: .*\n", ' // The flower box is not used here\n'),
    ('no flower box drawing', r"const drawBox=\(\)=>\{if\(WORK\)return;", 'const drawBox=()=>{return;'),
    ('point only at what is there', r"if\(!WORK&&k!=='pots'&&k!=='stall'\|\|nowNamed\(\)\[k\]\)", "if(k==='house'||nowNamed()[k])"),
    ('board only covers', r"\|\|!\$\('mail'\)\.hidden,uncover", ',uncover'),
    ('names of things', r"^const nowNamed=.*$", "const nowNamed=()=>({shed:'Shed',board:'Board',pots:D.parked.length?'Parked':'',stall:seen?.stall.length?'Finished':''});"),
    ('headline', r"^const say=\(\)=>\{.*$", "const say=()=>{if(S.view!=='over')return;const you=D.agents.find(a=>a.state==='waiting'),n=D.agents.length;$('today').textContent=!started?'':you?you.project+' needs you':n?n+' at work':D.projects.length||D.parked.length?'All quiet':'Give Claude a task to plant a bed';$('today').onclick=()=>you&&D.projects.some(p=>p.name===you.project)&&openBed(you.project)};"),
    ('no signpost label', r"if\(k==='swap'\)\{b\.setAttribute.*?'w'\)\}", ''),
    ('no practice card', r"^ else if\(S\.thing==='box'\)\{.*\n", ''),
    ('no mailbox to open', r"if\(k==='mail'\)return openMail\(\);", ''),
    ('no W key', r"if\(\(e\.key==='w'.*?return swap\(\);", ''),
    ('no W in the legend', r""",\['<path d="M25 48V6".*?'Press W for work'\]\]\.filter\(.*?\)\.map""", '].map'),
    ('no practice week', r",lang=live\.find\(p=>p\.name==='[^']*'\)", ',lang=null'),
    ('no mailbox updates', r";if\(!\$\('mail'\)\.hidden&&!same\(old\.mail,D\.mail\)\)drawMail\(\)", ''),
    ('an empty garden is fine', r"const good=d=>Array\.isArray\(d\?\.projects\)&&d\.projects\.length>0", 'const good=d=>Array.isArray(d?.projects)'),
    ('plain error', r"console\.error\(WORK\?'[^']*':e\)", 'console.error(e)'),
    ('no second garden data', r"^// The \w+ garden: the server answers[\s\S]*?(?=^const pollHome=)", ''),
    ('no second garden gardeners', r"tryTake\(TEST\?d:\{\.\.\.d,now:.*?\}\)\}else", 'tryTake(d)}else'),
    ('no data before the 3D is ready', r"\{if\(!document\.hidden\)\{poll\(\);G\?\.uncover\(\)\}\}", '{if(!document.hidden&&window.ready){poll();G?.uncover()}}'),      # else a slow first download leaves the plain version on
    ('one place to ask', r"await\(WORK&&!TEST\?pollWork\(\):pollHome\(\)\)", 'await pollHome()'),
    ('no mailbox to close', r"const openBoard=\(\)=>\{closeMail\(\);", 'const openBoard=()=>{'),
    ('escape closes the board', r"!\(\$\('board'\)\.hidden&&\$\('mail'\)\.hidden\)\)\{e\.stopImmediatePropagation\(\);closeBoard\(\);closeMail\(\)\}", "!$('board').hidden){e.stopImmediatePropagation();closeBoard()}"),
    ('no mailbox panel', r"^/\* -+ The mailbox\.[\s\S]*?querySelector\('button'\)\.onclick=closeMail;\n", ''),
    ('one board', r"fetch\(\(WORK\?'/workboard\?v=':'/board\?v='\)\+B\.v,", "fetch('/board?v='+B.v,"),
    ('one board, no extra header', r",headers:WORK\?\{'X-Garden':'1'\}:\{\}\}\);if\(WORK&&r\.status===404\)\{.*?continue\}", '});'),
    ('one board, comment', r"if\(!TEST\)follow\(\);.*$", 'if(!TEST)follow();'),
]
CSS = [('no mailbox', r"^/\* The mailbox: [\s\S]*?(?=^/\* A note can be)", ''), ('one garden', r"^/\* Two gardens\.[\s\S]*?(?=^#veil)", ''), ('one garden, veil', r"\.work #veil\{[^}]*\}", '')]
HTML = [('one garden', r'<b id="which">.*?</b>', ''), ('no mailbox', r'^<section id="mail".*\n', '')]

def change(text, changes, name):
    for what, find, put in changes:
        text, n = re.subn(find, lambda m: put, text, flags=re.M)
        if n != 1: sys.exit(f'{name}: "{what}" matched {n} times, not once. Update the pattern in tools/port_page.py. Nothing was written.')
    return text

if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    src = Path(sys.argv[1]); read = lambda f: (src / f).read_text('utf-8')
    done = {'garden3.js': change(read('garden3.js'), JS, 'garden3.js'), 'garden3.css': change(read('garden3.css'), CSS, 'garden3.css'), 'garden3.src.html': change(read('garden3.src.html'), HTML, 'garden3.src.html'), 'build_garden3.py': read('build_garden3.py')}
    OUT.mkdir(parents=True, exist_ok=True)
    for f, text in done.items(): (OUT / f).write_text(text, 'utf-8', newline='\n')
    subprocess.run([sys.executable, 'build_garden3.py'], cwd=OUT, check=True)
    print('Page updated in', OUT)

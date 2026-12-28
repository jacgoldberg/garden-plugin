"""The garden's server: one page, only for this computer, at http://127.0.0.1:<port>.
The hooks start it. It reads what they wrote in the data folder, and saves only board.json (what is pinned) and server.json (that it is running).
It stops by itself when nobody has looked at the garden or used Claude for half an hour, and when the plugin is removed.
Run by hand: python garden_server.py <data folder>"""
import sys
sys.dont_write_bytecode = True
import hashlib, json, math, os, re, socket, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import garden

if len(sys.argv) != 2: sys.exit(__doc__)
DATA = Path(sys.argv[1]).resolve()
PORT, PAGE, NOW = garden.port(DATA), Path(__file__).resolve().parent.parent / 'page' / 'garden3.html', DATA / 'now'
SESSIONS = Path(os.environ.get('CLAUDE_CONFIG_DIR') or Path.home() / '.claude') / 'sessions'
ME = hashlib.sha256(str(DATA).encode()).hexdigest()[:16]            # tells this garden from another one on the same port

# ---------- Is the Claude session behind a status file still there? Read only. Nothing from here goes to the page ----------
# Claude Code keeps these small files for itself and may change them. If they are missing or different, a gardener just goes home a little later
def started(pid):
    """When this process started, in Windows ticks. 0 if it isn't running, None if that can't be told. It only asks; it never signals or stops anything."""
    if os.name != 'nt':
        try: os.kill(pid, 0)                                                   # signal 0 only asks
        except ProcessLookupError: return 0
        except OSError: pass
        return None
    import ctypes
    from ctypes import wintypes as w
    k = ctypes.WinDLL('kernel32', use_last_error=True)
    k.OpenProcess.restype, k.OpenProcess.argtypes = w.HANDLE, [w.DWORD, w.BOOL, w.DWORD]
    k.GetExitCodeProcess.argtypes, k.GetProcessTimes.argtypes, k.CloseHandle.argtypes = [w.HANDLE, ctypes.POINTER(w.DWORD)], [w.HANDLE] + [ctypes.POINTER(w.FILETIME)] * 4, [w.HANDLE]
    h = k.OpenProcess(0x1000, False, pid)                                       # PROCESS_QUERY_LIMITED_INFORMATION
    if not h: return 0 if ctypes.get_last_error() == 87 else None               # 87: no such process
    try:
        code, t = w.DWORD(), [w.FILETIME() for _ in range(4)]
        if not k.GetExitCodeProcess(h, ctypes.byref(code)) or not k.GetProcessTimes(h, *map(ctypes.byref, t)): return None
        return (t[0].dwHighDateTime << 32 | t[0].dwLowDateTime) if code.value == 259 else 0      # 259: still running
    finally: k.CloseHandle(h)

known_once = set()
def sessions():
    """{session id: 'busy', 'idle' (for over a minute) or 'ended'}, and whether every file could be read. None if the folder can't be read."""
    out, whole = {}, True
    try: files = [f for f in os.listdir(SESSIONS) if re.fullmatch(r'\d+\.json', f)]
    except OSError: return None, False
    for f in files:
        try:
            j = json.loads((SESSIONS / f).read_text('utf-8')); sid, pid, was = str(j['sessionId']), int(j['pid']), str(j.get('procStart') or '')
            t = started(pid)
            if t == 0 or (t and was.isdigit() and abs(int(was) - t) > 20_000_000): s = 'ended'      # gone, or another program has its number now (over 2 seconds apart)
            else: s = 'idle' if j.get('status') == 'idle' and time.time() - float(j['updatedAt']) / 1000 > 60 else 'busy'
            if out.get(sid) in (None, 'ended') or s == 'busy': out[sid] = s
        except (OSError, ValueError, KeyError, TypeError, AttributeError): whole = False
    known_once.update(out)
    return out, whole

bad, badlock = {}, threading.Lock()
def fate(key, state, helpers, known, whole):
    """'gone' when the session ended or was stopped mid-job, 'resting' when only its helpers still work, else ''. Needs two bad checks in a row, at least 3 seconds apart."""
    s = None if known is None else known.get(key[1]) or ('ended' if whole else None)
    now = 'gone' if s == 'ended' else ('resting' if helpers else 'gone') if s == 'idle' and state == 'working' else ''
    with badlock:
        if not now: bad.pop(key, None); return ''
        return now if time.monotonic() - bad.setdefault(key, time.monotonic()) >= 3 else ''

def moved(path):
    """When the session's own record last grew. Only the time is read, never what it says."""
    try: return os.path.getmtime(path) if isinstance(path, str) and path else 0
    except (OSError, ValueError): return 0

def agents():
    """Who is out. Working ones are hidden after 45 quiet minutes, or 4 hours with helpers; waiting ones after 12 hours. They also go when their session does."""
    out, text, open_, hide = [], lambda v, n=60: str(v)[:n], None, garden.settings(DATA).get('hide_task_names') is True
    for f in sorted(NOW.glob('*.json')):
        try:
            j, wrote = json.loads(f.read_text('utf-8')), f.stat().st_mtime
            state, grew, sid = str(j.get('state')), moved(j.get('transcript')), str(j.get('session') or '')
            help_ = [h for h in j.get('helpers') or [] if isinstance(h, dict)][:5]
            if state == 'waiting' and j.get('moves') and grew > float(j.get('since', wrote)) + 2: state = 'working'      # the question was answered: the session went on
            age = time.time() - max(wrote, grew)
            if state not in ('working', 'waiting', 'resting') or age > (12 * 3600 if state == 'waiting' else 4 * 3600 if help_ else 45 * 60): continue
            one = {'id': hashlib.sha256(f.stem.encode()).hexdigest()[:10], 'bed': str(j.get('bed') or ''), 'named': bool(j.get('task')), 'task': text(j.get('task') or 'Working') if not hide else 'Working', 'step': int(j.get('step') or 0), 'steps': int(j.get('steps') or 0), 'state': state, 'skill': text(j.get('skill') or '', 20), 'needs': text(j.get('needs') or '') if not hide or not j.get('asked') else 'you',
                   'helpers': [{'task': 'Helping' if hide else text(h.get('task') or 'Helping'), 'skill': text(h.get('skill') or '', 20)} for h in help_]}
            if sid:
                open_ = open_ or sessions(); end = fate((f.stem, sid), state, help_, open_[0], open_[1] and sid in known_once)
                if end == 'gone': continue
                if end: one['state'] = end
            out.append(one)
        except (OSError, ValueError, KeyError, TypeError, AttributeError): pass
    return out

# ---------- Beds: the folders Claude has worked in ----------
LIVE, PARK = 12, 30 * 86400
def names(keys):
    """A bed is called after its folder, or what settings.json says. Two folders with one name also get the name of the folder they are in."""
    own = garden.settings(DATA).get('names'); own = own if isinstance(own, dict) else {}; out, used = {}, set()
    base = {k: str(own.get(k) or own.get(os.path.basename(k)) or os.path.basename(k) or 'Odd jobs')[:60] for k in keys}
    for k in sorted(keys):
        n = base[k] if list(base.values()).count(base[k]) == 1 else f'{base[k]} ({os.path.basename(os.path.dirname(k)) or "odd jobs"})'
        m, i = n, 2
        while m in used: m, i = f'{n} {i}', i + 1
        used.add(m); out[k] = m
    return out

def data():
    beds, now, hide = {k: b for k, b in garden.read(DATA / 'beds.json', {}).items() if isinstance(b, dict) and not garden.hidden(DATA, k)}, [a for a in agents() if not garden.hidden(DATA, a['bed'])], garden.settings(DATA).get('hide_task_names') is True
    for a in now: beds.setdefault(a['bed'], {'last': time.time()})
    called, order = names(list(beds)), sorted(beds, key=lambda k: -float(beds[k].get('last') or 0)); projects = []
    for i, k in enumerate(order):
        busy = [a for a in now if a['bed'] == k]
        if not busy and (i >= LIVE or time.time() - float(beds[k].get('last') or 0) > PARK): projects.append({'name': called[k], 'parked': True}); continue
        jobs = [{'text': 'A job' if hide else str(t)[:60], 'done': True} for t in beds[k].get('jobs') or [] if t not in [a['task'] for a in busy]] + [{'text': a['task'], 'done': False} for a in busy]
        projects.append({'name': called[k], 'status': 'running', 'next': '', 'tasks': jobs or [{'text': 'Next job', 'done': False}]})
    projects.sort(key=lambda p: p['name'].lower())
    return {'projects': projects, 'now': [{**{k: v for k, v in a.items() if k not in ('bed', 'named')}, 'project': called[a['bed']]} for a in now], 'version': PAGE.stat().st_mtime}

# ---------- The board. "garden.py board" posts cards here, and the open page gets them at once ----------
SAVED, changed = DATA / 'board.json', threading.Condition()
KINDS = ('number', 'bars', 'pie', 'line', 'table', 'note', 'steps')

def tidy(c):
    """One card, checked and trimmed. Raises ValueError with a plain reason."""
    if not isinstance(c, dict) or c.get('kind') not in KINDS: raise ValueError('kind must be one of: ' + ', '.join(KINDS))
    kind, txt = c['kind'], lambda v, n=80: '' if v is None else str(v)[:n]
    def num(v):
        if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v): raise ValueError(f'{kind}: {v!r} is not a number')
        return v
    def some(v, n, what):
        if not isinstance(v, list) or not 0 < len(v) <= n: raise ValueError(f'{kind}: {what} must be a list of 1 to {n}')
        return v
    def pairs(v, n, what):
        if any(not isinstance(p, list) or len(p) != 2 for p in some(v, n, what)): raise ValueError(f'{kind}: each of {what} must be [name, number]')
        return [[txt(a, 40), num(b)] for a, b in v]
    out = {'kind': kind, 'title': txt(c.get('title')), 'unit': txt(c.get('unit'), 12), 'note': txt(c.get('note'), 160)}
    if kind == 'number': out['value'] = c['value'] if isinstance(c.get('value'), str) and len(c['value']) <= 24 else num(c.get('value'))
    elif kind in ('bars', 'pie'):
        out['rows'] = pairs(c.get('rows'), 12, 'rows')
        if any(v < 0 for _, v in out['rows']): raise ValueError(f'{kind}: no numbers below zero, use a table')
    elif kind == 'line':
        out['series'] = [{'name': txt(q.get('name'), 24), 'points': pairs(q.get('points'), 400, 'points')} for q in some(c.get('series') or [{'points': c.get('points')}], 3, 'series')]
        if any([p[0] for p in q['points']] != [p[0] for p in out['series'][0]['points']] for q in out['series']): raise ValueError('line: every series needs the same dates or names')
    elif kind == 'table': out['columns'], out['rows'] = [txt(x, 40) for x in some(c.get('columns'), 6, 'columns')], [[txt(x) for x in some(q, 6, 'each row')] for q in some(c.get('rows'), 20, 'rows')]
    elif kind == 'note':
        out['text'] = txt(c.get('text'), 9999).replace('\r\n', '\n').strip('\n')                # a whole letter fits: line breaks and blank lines are kept
        if len(out['text']) > 1500: raise ValueError(f"note: {len(out['text'])} characters, 1500 at most")      # never cut a letter short unseen
    else: out['items'] = [{'text': txt(i if isinstance(i, str) else i.get('text')), 'done': not isinstance(i, str) and bool(i.get('done'))} for i in some(c.get('items'), 10, 'items')]
    return out

class Board:
    """What is pinned. With no file to save to, it is in memory only."""
    def __init__(self, saved=None):
        self.v, self.saved, self.asking, self.asked = int(time.time() * 1000), saved, 0, -99
        try: self.now = json.loads(saved.read_text('utf-8')) if saved else {'title': '', 'cards': [], 'point': 0}
        except (OSError, ValueError): self.now = {'title': '', 'cards': [], 'point': 0}
    def post(self, j):
        do, now = j.get('do', 'show'), dict(self.now)
        if do in ('show', 'add'):
            cards = [tidy(c) for c in j.get('cards') or []]
            if not cards: raise ValueError('no cards')
            now = {'title': str(j.get('title') or (now['title'] if do == 'add' else ''))[:80], 'cards': (now['cards'] if do == 'add' else []) + cards, 'point': 0, 'private': bool(j.get('private') or (do == 'add' and now.get('private')))}
            if len(now['cards']) > 6: raise ValueError('six cards at most')
        elif do == 'point': now['point'] = max(0, min(len(now['cards']), int(j.get('card', 0))))
        elif do == 'clear': now = {'title': '', 'cards': [], 'point': 0}
        else: raise ValueError('do must be show, add, point or clear')
        with changed:
            self.now, self.v = now, max(self.v + 1, int(time.time() * 1000)); changed.notify_all()
        if self.saved: self.saved.write_text(json.dumps({'title': '', 'cards': [], 'point': 0} if now.get('private') else now), 'utf-8')      # private cards stay in memory only
    def wait(self, seen):
        with changed:
            self.asking += 1
            try: changed.wait_for(lambda: self.v != seen, 20)
            finally: self.asking -= 1; self.asked = time.monotonic()
            return {'v': self.v, **self.now}
    def on_screen(self): return self.asking > 0 or time.monotonic() - self.asked < 3
board = Board(SAVED)
looked = time.monotonic()                                            # when the page last asked for something

class Page(BaseHTTPRequestHandler):
    def do_GET(self):
        global looked
        if self.headers.get('Host') != f'127.0.0.1:{PORT}': return self.send_error(403)
        path = self.path.split('?')[0]
        if path == '/hello': body, kind = json.dumps({'garden': ME, 'version': garden.VERSION}).encode(), 'application/json'
        elif path == '/': body, kind = PAGE.read_bytes(), 'text/html'
        elif path == '/data': body, kind = json.dumps(data()).encode(), 'application/json'
        elif path == '/board':
            m = re.search(r'[?&]v=(\d+)', self.path); body, kind = json.dumps(board.wait(int(m[1]) if m else 0)).encode(), 'application/json'
        else: return self.send_error(404)
        if path != '/hello': looked = time.monotonic()
        self.send_response(200)
        for k, v in {'Content-Type': kind + '; charset=utf-8', 'Content-Length': str(len(body)), 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff'}.items(): self.send_header(k, v)
        try: self.end_headers(); self.wfile.write(body)
        except ConnectionError: pass
    def do_POST(self):
        # Only a program on this computer may post. A web page can't: it would send Origin, or need a permission this server never gives.
        if self.headers.get('Host') != f'127.0.0.1:{PORT}' or self.headers.get('Origin') or self.headers.get('X-Garden') != '1': return self.send_error(403)
        if self.path == '/stop': self.answer(200, 'ok'); threading.Thread(target=self.server.shutdown, daemon=True).start(); return
        if self.path != '/board': return self.send_error(404)
        try:
            n = int(self.headers.get('Content-Length', 0))
            if not 0 < n <= 65536: raise ValueError('too big or empty')
            j = json.loads(self.rfile.read(n))
            if not isinstance(j, dict): raise ValueError('send an object')
            seen = board.on_screen(); board.post(j); code, say = 200, 'ok' if seen or j.get('do') == 'clear' else 'ok, but the garden is not on screen now'
        except (ValueError, KeyError, TypeError, AttributeError) as e: code, say = 400, str(e)
        self.answer(code, say)
    def answer(self, code, say):
        body = say.encode(); self.send_response(code); self.send_header('Content-Type', 'text/plain; charset=utf-8'); self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body)
    def log_message(self, *a): pass

class Server(ThreadingHTTPServer):
    daemon_threads, allow_reuse_address = True, os.name != 'nt'      # on Windows, "reuse" would let two servers share one port
    def server_bind(self):
        if os.name == 'nt': self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()
    def handle_error(self, *a): pass

def ask(port, path, body=None):
    r = urllib.request.Request(f'http://127.0.0.1:{port}{path}', body, {'X-Garden': '1'})
    return urllib.request.build_opener(urllib.request.ProxyHandler({})).open(r, timeout=2).read()

def watch(server):
    """Says "still here" every 15 seconds, and stops the server when it isn't needed or its folder is gone."""
    mine, began = DATA / 'server.json', time.monotonic()
    while True:
        time.sleep(15)
        try:
            last = max([f.stat().st_mtime for f in NOW.glob('*.json')], default=0)
            quiet = time.monotonic() - max(looked, began) > 1800 and time.time() - last > 1800 and not board.asking
            if quiet or not PAGE.exists() or garden.read(mine, {}).get('pid') != os.getpid() or garden.port(DATA) != PORT: break
            os.utime(mine)
        except OSError: break
    server.shutdown()

def main():
    mine, problem = DATA / 'server.json', DATA / 'problem'
    old = garden.read(mine, {})
    if old.get('port') and (old.get('version') != garden.VERSION or old['port'] != PORT):      # after an update or a new port, the old one makes way
        try:
            if json.loads(ask(int(old['port']), '/hello'))['garden'] == ME: ask(int(old['port']), '/stop', b'{}')
        except (OSError, ValueError, KeyError, TypeError): pass
    for i in range(20):
        try: server = Server(('127.0.0.1', PORT), Page); break
        except OSError: time.sleep(.1)
    else:
        try: same = json.loads(ask(PORT, '/hello'))['garden'] == ME
        except (OSError, ValueError, KeyError, TypeError): same = False
        if not same: problem.write_text('port in use', 'utf-8')
        return
    problem.unlink(missing_ok=True); garden.write(str(mine), {'pid': os.getpid(), 'port': PORT, 'version': garden.VERSION})
    threading.Thread(target=watch, args=(server,), daemon=True).start()
    try: server.serve_forever()
    finally:
        server.server_close()
        if garden.read(mine, {}).get('pid') == os.getpid(): mine.unlink(missing_ok=True)

if __name__ == '__main__': main()

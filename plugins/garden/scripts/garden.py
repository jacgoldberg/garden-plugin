"""The garden's small helper. Claude Code runs it from the plugin's hooks; Claude runs it to name a task or pin something on the board.

  garden.py hook                                              reads one hook event from stdin
  garden.py task  --data D --session S "Fixing the login"     names what this session is doing
        [--step 2 --steps 4] [--skill build|fix|research] [--waiting "your OK on the plan"] [--done]
  garden.py board --data D < cards.json                       pins cards on the board (see BOARD below)
  garden.py bed   --data D "website" "My shop"                gives a bed a nicer name
  garden.py port  --data D 8888                               moves the garden to another port
  garden.py open  --data D                                    starts the garden if needed and opens it in the browser

It needs only Python 3.8 or later. A hook must never get in Claude's way: whatever goes wrong, it says nothing and exits 0.
"""
import json, os, re, sys, time

sys.dont_write_bytecode = True
VERSION, PORT, URL = '0.1.0', 8777, 'http://127.0.0.1:%d'
HERE = os.path.dirname(os.path.abspath(__file__))
BOARD = """{"title": "This week", "cards": [
  {"kind": "number", "title": "Steps done", "value": 24, "unit": "", "note": "6 more than last week"},
  {"kind": "bars",   "title": "Time by project", "unit": "h", "rows": [["Website", 5], ["Garden", 8]]},
  {"kind": "pie",    "title": "Spending", "unit": "$", "rows": [["Food", 120], ["Fun", 60]]},
  {"kind": "line",   "title": "Visitors", "points": [["2026-01-01", 3], ["2026-01-02", 5]]},
  {"kind": "table",  "title": "Options", "columns": ["Name", "Price"], "rows": [["A", "$10"]]},
  {"kind": "note",   "title": "Why", "text": "One or two short sentences, or a whole draft up to 1500 characters."},
  {"kind": "steps",  "title": "Plan", "items": [{"text": "First", "done": true}, "Second"]}]}
"do": "show" (default, replaces the board), "add", "clear", or {"do": "point", "card": 2} to frame one card.
"private": true keeps the cards out of the saved file."""

# ---------- Files. Everything is in the plugin's own data folder ----------
def at(data, *parts): return os.path.join(data, *parts)
def read(path, other):
    try:
        with open(path, encoding='utf-8') as f: j = json.load(f)
        return j if isinstance(j, type(other)) else other
    except (OSError, ValueError): return other
def write(path, j):
    os.makedirs(os.path.dirname(path), exist_ok=True); tmp = '%s.%d.tmp' % (path, os.getpid())
    with open(tmp, 'w', encoding='utf-8') as f: json.dump(j, f)
    for i in range(20):                                     # on Windows this fails for a moment while the server reads the file
        try: return os.replace(tmp, path)
        except PermissionError: time.sleep(.02)
    os.remove(tmp)
class Lock:
    """Helpers start and stop at the same time, so one hook at a time may change the files."""
    def __init__(self, data): self.path = at(data, 'lock')
    def __enter__(self):
        os.makedirs(os.path.dirname(self.path), exist_ok=True); end = time.monotonic() + 1
        while True:
            try: os.close(os.open(self.path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)); return self
            except (FileExistsError, PermissionError):
                try:
                    if time.time() - os.path.getmtime(self.path) > 5: os.remove(self.path); continue      # left behind by a hook that was stopped
                except OSError: pass
                if time.monotonic() > end: raise TimeoutError
                time.sleep(.01)
    def __exit__(self, *a):
        for i in range(20):
            try: return os.remove(self.path)
            except FileNotFoundError: return
            except OSError: time.sleep(.01)
def settings(data): return read(at(data, 'settings.json'), {})
def port(data):
    try: n = int(settings(data).get('port', PORT))
    except (TypeError, ValueError): return PORT
    return n if 1024 <= n <= 65535 else PORT
def status_file(data, session): return at(data, 'now', re.sub(r'[^\w-]', '', str(session))[:80] + '.json')

def short(s, limit=60):
    """Plain words for a sign: no links, no file paths."""
    s = re.sub(r'https?://\S+|\b[A-Za-z]:[\\/]\S*|(?<!\w)[~.]{0,2}[\\/][\w.-]+[\\/]\S*|[`*_]{1,3}(?=\S)|(?<=\S)[`*_]{1,3}', '', str(s)); s = re.sub(r'[\s\x00-\x1f]+', ' ', s).strip(' ,;-')
    return s if len(s) <= limit else s[:limit].rsplit(' ', 1)[0].rstrip(' ,;-') + '\u2026'

# ---------- Which bed: the project folder Claude works in ----------
def real(p): return os.path.normcase(os.path.realpath(p)).replace('\\', '/').rstrip('/')
def repo(folder):
    """The git project this folder is in. A worktree belongs to its main project."""
    while True:
        g = os.path.join(folder, '.git')
        if os.path.isdir(g): return folder
        if os.path.isfile(g):
            try:
                with open(g, encoding='utf-8') as f: m = re.match(r'gitdir: (.+?)[\\/]\.git[\\/]worktrees[\\/]', f.read(4096))
            except (OSError, ValueError): m = None
            return m[1] if m else folder
        up = os.path.dirname(folder)
        if up == folder: return ''
        folder = up
def bed(cwd, project=''):
    """The folder that stands for this work, or '' for odd jobs: work in the home folder, a temporary folder or a whole drive."""
    import tempfile
    if not cwd: return ''
    home, here, top = real(os.path.expanduser('~')), real(cwd), repo(os.path.abspath(cwd))
    if top and real(top) == home: top = ''
    if not top and project and (here + '/').startswith(real(project) + '/'): top = project
    top = os.path.realpath(top or cwd); key = real(top)
    temps = {real(tempfile.gettempdir())} | {real(p) for p in ('/tmp', '/private/tmp') if os.name != 'nt'}
    if key in ('', home) or re.fullmatch(r'[a-z]:', key) or 'scratch-workspaces' in key or any((key + '/').startswith(t + '/') for t in temps): return ''
    return top.replace('\\', '/')
def hidden(data, key): return any(str(h) and (str(h) == os.path.basename(key) or real(str(h)) == real(key)) for h in settings(data).get('hide') or []) if key else False

# ---------- The server: start it, or leave the running one alone ----------
def running(data):
    """True if a server of this version checked in lately. It touches server.json every 15 seconds, so nothing here waits for the network."""
    try: return time.time() - os.path.getmtime(at(data, 'server.json')) < 60 and read(at(data, 'server.json'), {}).get('version') == VERSION and read(at(data, 'server.json'), {}).get('port') == port(data)
    except OSError: return False
def start(data):
    if running(data): return
    import subprocess
    env = {**os.environ, 'PYTHONIOENCODING': 'utf-8'}
    o = dict(stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, close_fds=True, cwd=os.path.expanduser('~'), env=env); run = [sys.executable, os.path.join(HERE, 'garden_server.py'), data]
    if os.name != 'nt': subprocess.Popen(run, start_new_session=True, **o); return
    flags = subprocess.CREATE_NO_WINDOW | subprocess.CREATE_NEW_PROCESS_GROUP
    try: subprocess.Popen(run, creationflags=flags | subprocess.CREATE_BREAKAWAY_FROM_JOB, **o)      # so it stays when this Claude window closes
    except OSError: subprocess.Popen(run, creationflags=flags, **o)

# ---------- Hooks ----------
KINDS = {'Explore': 'Looking around', 'Plan': 'Planning', 'general-purpose': 'Helping', 'claude': 'Helping', '': 'Helping'}
SKILL = {'Explore': 'research', 'Plan': 'research'}
def job_done(data, st):
    """A named job that is finished blooms in its bed."""
    if not st.get('task'): return
    beds = read(at(data, 'beds.json'), {}); b = beds.setdefault(st['bed'], {}); b['jobs'] = ([j for j in b.get('jobs', []) if j != st['task']] + [st['task']])[-11:]; b['last'] = time.time(); write(at(data, 'beds.json'), beds); st['task'] = ''

def change(data, j, event):
    """One hook event: read this session's file, change it, write it back."""
    path, now = status_file(data, j['session_id']), time.time(); st = read(path, {})
    if event == 'SessionEnd':
        try: os.remove(path)
        except OSError: pass
        return
    if event == 'UserPromptSubmit':
        key = bed(j.get('cwd') or '', os.environ.get('CLAUDE_PROJECT_DIR', ''))
        if hidden(data, key):
            if st: os.remove(path)
            return
        beds = read(at(data, 'beds.json'), {}); beds.setdefault(key, {})['last'] = now; write(at(data, 'beds.json'), beds)
        if not st.get('helpers') and st.get('state') != 'resting': st = {'task': ''}      # a new job, unless helpers are still on the last one
        st.update(bed=key, session=str(j['session_id']), state='working', needs='', pending=[], transcript=str(j.get('transcript_path') or ''))
    if not st: return                                       # nothing is out for this session
    st.setdefault('helpers', []); tool, inp = j.get('tool_name'), j.get('tool_input') if isinstance(j.get('tool_input'), dict) else {}
    def state(s, needs='', moves=False): st.update(state=s, needs=needs, moves=moves, since=now)
    if event == 'PreToolUse':
        if tool in ('Agent', 'Task'): st['pending'] = (st.get('pending', []) + [[str(inp.get('subagent_type') or ''), short(inp.get('description') or '')]])[-20:]
        elif j.get('agent_id'): return
        elif tool == 'AskUserQuestion': state('waiting', 'an answer')
        elif tool == 'ExitPlanMode': state('waiting', 'a look at the plan')
    elif event in ('PostToolUse', 'PostToolUseFailure'):
        if st.get('state') == 'waiting' and not j.get('agent_id'): state('working')
    elif event == 'Notification':
        if j.get('notification_type') == 'permission_prompt': state('waiting', 'your permission', True)
        elif str(j.get('notification_type')).startswith('elicitation_'): state('waiting', 'an answer', True)
    elif event == 'SubagentStart':
        kind, wait = str(j.get('agent_type') or ''), st.get('pending', []); mine = next((p for p in wait if p[0] == kind), None) or next((p for p in wait if not p[0]), None)
        if mine: wait.remove(mine)
        if j.get('agent_id') and all(h.get('id') != j['agent_id'] for h in st['helpers']): st['helpers'].append({'id': j['agent_id'], 'task': (mine or ['', ''])[1] or KINDS.get(kind, 'Helping'), 'skill': SKILL.get(kind, '')})
    elif event == 'SubagentStop':
        left = [h for h in st['helpers'] if h.get('id') != j.get('agent_id')]
        if len(left) == len(st['helpers']): return          # one of Claude Code's own small agents
        st['helpers'] = left
        if st.get('state') == 'resting' and not left: job_done(data, st); state('done')
    elif event in ('Stop', 'Interrupt'):
        if isinstance(j.get('background_tasks'), list):
            out = [t for t in j['background_tasks'] if isinstance(t, dict) and t.get('type') in ('subagent', 'teammate', 'workflow')]
            if not out: st['helpers'] = []
            elif not st['helpers']: st['helpers'] = [{'id': t.get('id'), 'task': short(t.get('description') or '') or 'Helping', 'skill': ''} for t in out]
        asked = re.search(r'\?[\s*_"\')\]]*$', str(j.get('last_assistant_message') or '')[-200:])
        if st.get('asked') and event == 'Stop': pass        # Claude said itself what it needs
        elif asked and event == 'Stop': state('waiting', 'an answer')
        elif st['helpers']: state('resting')
        else:
            if event == 'Stop': job_done(data, st)
            state('done')
    elif event == 'StopFailure': state('waiting', 'a look: an error stopped Claude')
    if event == 'UserPromptSubmit': st['asked'] = False
    write(path, st)

def hook():
    raw = sys.stdin.buffer.read()
    if not raw.strip() or os.environ.get('GARDEN_OFF'): return          # empty: the other Python already did it
    j, data = json.loads(raw.decode('utf-8', 'replace')), os.environ.get('CLAUDE_PLUGIN_DATA', '')
    event = j.get('hook_event_name')
    if not data or not j.get('session_id'): return
    if event != 'SessionStart':
        with Lock(data): change(data, j, event)
        if event == 'UserPromptSubmit': start(data)
        return
    os.makedirs(at(data, 'now'), exist_ok=True); start(data)
    if j.get('source') == 'compact': return
    where, out = URL % port(data), {'hookSpecificOutput': {'hookEventName': 'SessionStart', 'additionalContext': 'The garden plugin shows this session as a gardener at %s. At the start of a real task (not a quick question), use the garden skill to give the task a short name.' % (URL % port(data))}}
    if os.path.exists(at(data, 'problem')): out = {'systemMessage': 'The garden could not start: another program uses port %d. Ask Claude to move the garden to another port.' % port(data)}
    elif not os.path.exists(at(data, 'welcomed')):
        open(at(data, 'welcomed'), 'w').close(); out['systemMessage'] = 'Your garden is at %s' % where
    print(json.dumps(out))

# ---------- What Claude runs ----------
def ask(data, path, body):
    import urllib.error, urllib.request
    try: return urllib.request.build_opener(urllib.request.ProxyHandler({})).open(urllib.request.Request(URL % port(data) + path, body, {'X-Garden': '1', 'Content-Type': 'application/json'}), timeout=5).read().decode()
    except urllib.error.HTTPError as e: sys.exit('Not shown: ' + e.read().decode('utf-8', 'replace')[:300])
    except OSError: sys.exit('Not shown: the garden is not running')
def up(data):
    """Starts the garden if needed and waits a few seconds for it."""
    start(data)
    for i in range(50):
        if running(data): return
        time.sleep(.1)
    sys.exit('The garden could not start. Is another program using port %d?' % port(data))

def main():
    import argparse
    a = argparse.ArgumentParser(description=__doc__, epilog=BOARD, formatter_class=argparse.RawDescriptionHelpFormatter); s = a.add_subparsers(dest='do', required=True)
    p = {k: s.add_parser(k) for k in ('task', 'board', 'bed', 'port', 'open')}
    for q in p.values(): q.add_argument('--data', required=True)
    q = p['task']; q.add_argument('--session', required=True); q.add_argument('name', nargs='?'); q.add_argument('--step', type=int, default=0); q.add_argument('--steps', type=int, default=0); q.add_argument('--skill', default=''); q.add_argument('--waiting'); q.add_argument('--done', action='store_true')
    p['bed'].add_argument('old'); p['bed'].add_argument('new'); p['port'].add_argument('number', type=int); o = a.parse_args(); data = os.path.abspath(o.data)
    if o.do == 'task':
        with Lock(data):
            path = status_file(data, o.session); st = read(path, {})
            if not st: sys.exit('No gardener is out for this session. That is fine; carry on.')
            if o.name: st['task'] = short(o.name)
            if o.steps: st.update(step=o.step, steps=o.steps)
            if o.skill: st['skill'] = o.skill[:20]
            if o.done: job_done(data, st); st.update(state='done', needs='', asked=False)
            elif o.waiting: st.update(state='waiting', needs=short(o.waiting), asked=True, moves=False)
            else: st.update(state='working', needs='', asked=False)
            write(path, st)
        print('ok')
    elif o.do == 'board':
        text = b'' if sys.stdin.isatty() else sys.stdin.buffer.read()
        if not text.strip(): sys.exit(BOARD)
        up(data); print(ask(data, '/board', text))
    elif o.do == 'bed':
        with Lock(data):
            j, beds = settings(data), read(at(data, 'beds.json'), {}); names = j.get('names') if isinstance(j.get('names'), dict) else {}
            found = [k for k in beds if o.old in (k, os.path.basename(k), names.get(k), names.get(os.path.basename(k)))]
            if not found: sys.exit('No bed is called that. Beds: ' + ', '.join(sorted(names.get(k) or os.path.basename(k) or 'Odd jobs' for k in beds)))
            j['names'] = {**names, found[0]: short(o.new, 40)}; write(at(data, 'settings.json'), j)
        print('ok')
    elif o.do == 'port':
        if not 1024 <= o.number <= 65535: sys.exit('Pick a number from 1024 to 65535')
        with Lock(data): write(at(data, 'settings.json'), {**settings(data), 'port': o.number})
        up(data); print('The garden is now at ' + URL % o.number)
    else:
        import webbrowser
        up(data); webbrowser.open(URL % port(data)); print(URL % port(data))

if __name__ == '__main__':
    if sys.argv[1:2] == ['hook']:
        try: hook(); sys.stdout.flush()
        except BaseException: pass
        os._exit(0)
    main()

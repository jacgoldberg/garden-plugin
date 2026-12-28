"""Feeds every hook made-up input and checks what the garden shows. Uses its own data folder and port, and stops its own server.
Run: python tests/test_garden.py"""
import http.client, json, os, shutil, socket, subprocess, sys, tempfile, time, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / 'plugins' / 'garden'; GARDEN = str(ROOT / 'scripts' / 'garden.py')
with socket.socket() as s: s.bind(('127.0.0.1', 0)); PORT = s.getsockname()[1]
D = tempfile.mkdtemp(prefix='garden-test-'); CONFIG = tempfile.mkdtemp(prefix='garden-config-'); BASE = 'C:/made-up' if os.name == 'nt' else '/made-up'
ENV = {**os.environ, 'CLAUDE_PLUGIN_DATA': D, 'CLAUDE_CONFIG_DIR': CONFIG, 'CLAUDE_PROJECT_DIR': ''}; ENV.pop('GARDEN_OFF', None)

def raw(text, env=ENV): return subprocess.run([sys.executable, GARDEN, 'hook'], input=text.encode(), env=env, capture_output=True, timeout=20)
def fire(event, session='one', cwd=BASE + '/shop', **more):
    r = raw(json.dumps({'hook_event_name': event, 'session_id': session, 'cwd': cwd, 'transcript_path': '', **more})); assert (r.returncode, r.stderr) == (0, b''), r; return r.stdout.decode()
def run(*a, text=b''): return subprocess.run([sys.executable, GARDEN, a[0], '--data', D, *a[1:]], input=text, env=ENV, capture_output=True, timeout=30)
def web(path, method='GET', body=None, **headers):
    c = http.client.HTTPConnection('127.0.0.1', PORT, timeout=5); c.request(method, path, body, {k.replace('_', '-'): v for k, v in headers.items()}); r = c.getresponse(); return r.status, r.read().decode()
def data(): return json.loads(web('/data')[1])
def me(session='one'):
    p = Path(D, 'now', session + '.json'); return json.loads(p.read_text('utf-8')) if p.exists() else None

class Garden(unittest.TestCase):
    @classmethod
    def setUpClass(c):
        Path(D, 'settings.json').write_text(json.dumps({'port': PORT})); c.hello = json.loads(fire('SessionStart', source='startup'))
        for i in range(100):
            if Path(D, 'server.json').exists(): return
            time.sleep(.1)
        raise AssertionError('the server did not start')
    @classmethod
    def tearDownClass(c):
        web('/stop', 'POST', '{}', X_Garden='1'); time.sleep(.7); left = Path(D, 'server.json').exists(); shutil.rmtree(D); shutil.rmtree(CONFIG); assert not left
    def setUp(self):
        for f in Path(D, 'now').glob('*.json'): f.unlink()
        Path(D, 'beds.json').unlink(missing_ok=True); Path(D, 'settings.json').write_text(json.dumps({'port': PORT}))

    def test_start(self):
        self.assertIn(str(PORT), self.hello['systemMessage']); self.assertIn('garden skill', self.hello['hookSpecificOutput']['additionalContext'])
        self.assertNotIn('systemMessage', json.loads(fire('SessionStart', source='resume')))       # the welcome comes once
        self.assertEqual(fire('SessionStart', source='compact'), '')
    def test_empty(self): self.assertEqual((data()['projects'], data()['now']), ([], []))
    def test_life(self):
        self.assertEqual(fire('UserPromptSubmit', prompt='a private thing'), ''); d = data()
        self.assertEqual([(a['project'], a['task'], a['state']) for a in d['now']], [('shop', 'Working', 'working')]); self.assertNotIn('private thing', Path(D, 'now', 'one.json').read_text() + Path(D, 'beds.json').read_text())
        self.assertEqual(run('task', '--session', 'one', 'Fixing the login', '--step', '1', '--steps', '3').returncode, 0); self.assertEqual((data()['now'][0]['task'], data()['now'][0]['steps']), ('Fixing the login', 3))
        fire('Stop', last_assistant_message='Done.', background_tasks=[]); d = data(); self.assertEqual(d['now'], []); self.assertEqual(d['projects'][0]['tasks'], [{'text': 'Fixing the login', 'done': True}])
        fire('SessionEnd', reason='other'); self.assertIsNone(me())
    def test_waiting(self):
        fire('UserPromptSubmit')
        for tool in ('AskUserQuestion', 'ExitPlanMode'):
            fire('PreToolUse', tool_name=tool, tool_input={}); self.assertEqual(data()['now'][0]['state'], 'waiting'); fire('PostToolUse', tool_name=tool); self.assertEqual(me()['state'], 'working')
        fire('PreToolUse', tool_name='AskUserQuestion', tool_input={}); fire('PostToolUseFailure', tool_name='AskUserQuestion'); self.assertEqual(me()['state'], 'working')
        fire('Stop', last_assistant_message='Shall I go on?'); self.assertEqual(data()['now'][0]['needs'], 'an answer')
        fire('UserPromptSubmit'); self.assertEqual(me()['state'], 'working'); fire('Interrupt', source='user'); self.assertEqual(data()['now'], [])
        fire('UserPromptSubmit'); fire('StopFailure', error='rate_limit'); self.assertEqual(data()['now'][0]['state'], 'waiting')
        fire('UserPromptSubmit'); run('task', '--session', 'one', '--waiting', 'your OK'); fire('Stop', last_assistant_message='Tell me.'); self.assertEqual(data()['now'][0]['needs'], 'your OK')
    def test_permission_clears_when_the_session_goes_on(self):
        t = Path(D, 'record'); t.write_text('x'); fire('UserPromptSubmit', transcript_path=str(t)); fire('Notification', notification_type='permission_prompt'); self.assertEqual(data()['now'][0]['needs'], 'your permission')
        os.utime(t, (time.time() + 5,) * 2); self.assertEqual(data()['now'][0]['state'], 'working')
    def test_helpers(self):
        fire('UserPromptSubmit'); fire('PreToolUse', tool_name='Agent', tool_input={'description': 'Check prices in C:/secret/file', 'subagent_type': 'Explore', 'prompt': 'p'})
        fire('SubagentStart', agent_id='a', agent_type='Explore'); fire('SubagentStart', agent_id='b', agent_type='Plan'); fire('SubagentStart', agent_id='b', agent_type='Plan')
        self.assertEqual([h['task'] for h in data()['now'][0]['helpers']], ['Check prices in', 'Planning']); fire('SubagentStop', agent_id='zz', agent_type=''); self.assertEqual(len(me()['helpers']), 2)
        fire('Stop', background_tasks=[{'id': '1', 'type': 'subagent'}]); self.assertEqual(data()['now'][0]['state'], 'resting')
        fire('SubagentStop', agent_id='a'); fire('SubagentStop', agent_id='b'); self.assertEqual(data()['now'], [])
    def test_many_at_once(self):
        fire('UserPromptSubmit')
        for e, n in (('SubagentStart', 5), ('SubagentStop', 0)):
            ps = [subprocess.Popen([sys.executable, GARDEN, 'hook'], stdin=subprocess.PIPE, env=ENV) for i in range(5)]
            for i, p in enumerate(ps): p.stdin.write(json.dumps({'hook_event_name': e, 'session_id': 'one', 'agent_id': str(i), 'agent_type': 'Plan'}).encode()); p.stdin.close()
            for p in ps: p.wait(20)
            self.assertEqual(len(me()['helpers']), n)
    def test_beds(self):
        fire('UserPromptSubmit', 'one', BASE + '/a/site'); fire('UserPromptSubmit', 'two', BASE + '/b/site'); fire('UserPromptSubmit', 'three', str(Path.home())); fire('UserPromptSubmit', 'four', tempfile.gettempdir())
        self.assertEqual([p['name'] for p in data()['projects']], ['Odd jobs', 'site (a)', 'site (b)']); self.assertEqual(len(data()['now']), 4)
        key = [k for k in json.loads(Path(D, 'beds.json').read_text()) if k.endswith('a/site')][0]; self.assertEqual(run('bed', key, 'My shop').returncode, 0); self.assertIn('My shop', [p['name'] for p in data()['projects']])
        Path(D, 'settings.json').write_text(json.dumps({'port': PORT, 'hide': ['site'], 'hide_task_names': True})); fire('UserPromptSubmit', 'one', BASE + '/a/site'); self.assertIsNone(me()); self.assertEqual([p['name'] for p in data()['projects']], ['Odd jobs'])
    def test_old_beds_rest(self):
        Path(D, 'beds.json').write_text(json.dumps({**{'/x/%d' % i: {'last': time.time() - i} for i in range(14)}, '/x/old': {'last': 1}})); self.assertEqual(sorted(p['name'] for p in data()['projects'] if p.get('parked')), ['12', '13', 'old'])
    def test_worktree(self):
        w = Path(D, 'w'); w.mkdir(); (w / '.git').write_text('gitdir: %s/shop/.git/worktrees/w\n' % BASE); fire('UserPromptSubmit', cwd=str(w)); self.assertEqual(data()['now'][0]['project'], 'shop')
    def test_bad_input(self):
        for text in ('', 'nonsense', '[]', '{}', '{"hook_event_name":"Stop"}', '{"hook_event_name":"New","session_id":"one"}', '{"hook_event_name":"UserPromptSubmit","session_id":"../../x","cwd":5}'):
            r = raw(text); self.assertEqual((r.returncode, r.stdout, r.stderr), (0, b'', b''), text)
        Path(D, 'now', 'bad.json').write_text('{'); Path(D, 'beds.json').write_text('[1'); self.assertEqual(data()['projects'], [])
        r = raw('{"hook_event_name":"Stop","session_id":"one"}', {**ENV, 'CLAUDE_PLUGIN_DATA': str(Path(GARDEN) / 'no')}); self.assertEqual((r.returncode, r.stderr), (0, b''))
    def test_requests(self):
        self.assertEqual(web('/')[0], 200); self.assertEqual(web('/data', Host='evil.example')[0], 403); self.assertEqual(web('/data', Host='localhost:%d' % PORT)[0], 403); self.assertEqual(web('/../scripts/garden.py')[0], 404)
        for h in ({}, {'X_Garden': '1', 'Origin': 'http://evil.example'}, {'X_Garden': '1', 'Host': 'evil.example'}):
            for path in ('/board', '/stop'): self.assertEqual(web(path, 'POST', '{}', **h)[0], 403)
    def test_board(self):
        ok = lambda j: run('board', text=json.dumps(j).encode()); self.assertEqual(ok({'title': 'T', 'cards': [{'kind': 'number', 'value': 3}]}).returncode, 0); self.assertEqual(json.loads(web('/board?v=0')[1])['cards'][0]['value'], 3)
        self.assertNotEqual(ok({'cards': [{'kind': 'magic'}]}).returncode, 0); ok({'cards': [{'kind': 'note', 'text': 'hush'}], 'private': True}); self.assertNotIn('hush', Path(D, 'board.json').read_text()); ok({'do': 'clear'}); self.assertEqual(json.loads(web('/board?v=0')[1])['cards'], [])
    def test_one_server(self):
        was = json.loads(Path(D, 'server.json').read_text())['pid']; p = subprocess.run([sys.executable, str(ROOT / 'scripts' / 'garden_server.py'), D], env=ENV, timeout=20); self.assertEqual(p.returncode, 0)
        self.assertFalse(Path(D, 'problem').exists()); self.assertEqual(json.loads(Path(D, 'server.json').read_text())['pid'], was)
        other = tempfile.mkdtemp(prefix='garden-other-'); Path(other, 'settings.json').write_text(json.dumps({'port': PORT})); subprocess.run([sys.executable, str(ROOT / 'scripts' / 'garden_server.py'), other], env=ENV, timeout=20)
        self.assertTrue(Path(other, 'problem').exists()); shutil.rmtree(other)

if __name__ == '__main__': unittest.main()

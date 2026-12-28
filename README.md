# The garden

A small live garden on your own computer that shows what Claude Code is doing.

- **Each bed is a project folder** Claude has worked in. Beds appear by themselves.
- **Each gardener is a Claude session.** Helpers (subagents) come out too.
- **A yellow lantern means Claude needs you.** The bed's sign turns yellow.
- **A flower blooms** when a named task is finished.
- **The board** shows numbers, charts and drafts when Claude pins them. Just ask: "put that on the board".

And there is a goose.

## What you need

- Claude Code 2.1.335 or newer. Check with `claude --version`.
- Python 3.8 or newer. Check with `python3 --version`, or `python --version` on Windows. Get it from [python.org](https://www.python.org/downloads/).
- A web browser, and the internet the first time you open the page (see "What leaves your computer").

It is made for Windows, Mac and Linux. It has been tested on Windows and Mac, not yet on Linux.

## Install

In a terminal. The repository is private for now, so your GitHub account needs access first:

```
claude plugin marketplace add jacgoldberg/garden-plugin
claude plugin install garden@the-garden
```

Then start Claude Code again.

## Open it

Go to **http://127.0.0.1:8777** in your browser, or tell Claude "open my garden". Give Claude a task in any project folder and a bed appears within about twenty seconds.

The garden starts when you use Claude, and stops by itself after half an hour with nobody looking and no Claude work.

## Change something

Ask Claude, in your own words:

- "Rename the garden bed *website* to *My shop*."
- "Move the garden to port 8888." Do this if it says another program uses its port.
- "Hide the folder *taxes* from the garden."
- "Hide task names in the garden." Good for a shared screen.

These are kept in one small file, `settings.json`, in the plugin's data folder:

```json
{"port": 8777, "names": {"website": "My shop"}, "hide": ["taxes"], "hide_task_names": true}
```

## What it stores

Everything is in the plugin's data folder on your computer, in `.claude/plugins/data/` in your home folder:

- The path of each project folder Claude worked in, when, and the short names of its last 11 finished tasks.
- For each open session: its folder, its state, its task name, its helpers' short task names, and where Claude Code keeps that session's record. The garden checks when that record last changed. It never reads what it says.
- The cards on the board, unless Claude marked them private.

It does **not** store what you type or what Claude answers. When a turn ends, it only checks whether Claude's last line is a question, so it can hold up the lantern.

## What leaves your computer

Your sessions, folders and tasks never do. The page can only be opened on this computer. To draw the garden, your browser downloads one drawing library (three.js) from cdn.jsdelivr.net. Without it, the page shows plain buttons instead.

## Remove it

```
claude plugin uninstall garden@the-garden
claude plugin marketplace remove the-garden
```

This also deletes its data. The garden page stops by itself within a minute.

## If it isn't working

- **The page won't open:** send Claude any message in a new session, wait a few seconds and try again.
- **No gardener comes out:** check that Python works (see above), then start Claude Code again.
- **On a Mac, a window asks to install developer tools:** that is Python missing. Install it from python.org.
- **Pause it:** set `GARDEN_OFF=1` before you start Claude, or run `claude plugin disable garden@the-garden`.

## For people who change the code

- `plugins/garden` is the plugin. `scripts/garden.py` handles the hooks and commands; `scripts/garden_server.py` serves the page.
- Edit `page/garden3.js`, `.css` or `.src.html`, then run `python build_garden3.py` in that folder. Never edit `garden3.html`.
- `tools/port_page.py` brings in a newer page from the garden this grew from. It lists every change made to the page.
- Test: `python tests/test_garden.py`, then `claude plugin validate --strict ./plugins/garden`.
- Raise `version` in `plugin.json` **and** `VERSION` in `garden.py` together. People only get an update when it changes.

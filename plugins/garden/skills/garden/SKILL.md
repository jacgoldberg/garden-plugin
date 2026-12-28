---
name: garden
description: Names what this session is doing in the user's garden (a live page where gardeners show Claude's sessions) and pins charts, numbers or drafts on its board. Use once at the start of any real task, when a number, chart, comparison or draft is easier seen than read, and when the user mentions the garden, a gardener, a bed or the board. Skip it for quick questions.
allowed-tools:
  - Bash(python3 "${CLAUDE_PLUGIN_ROOT}/scripts/garden.py" *)
  - Bash(python "${CLAUDE_PLUGIN_ROOT}/scripts/garden.py" *)
---

# The garden

Each project folder is a bed and each Claude session is a gardener. Hooks already show when you work, wait, use helpers and finish. You add what hooks can't know: a friendly task name, and cards on the board.

On Windows write `python` instead of `python3` if `python3` doesn't work.

## Name the task

Once, when a real task starts, and again only if the task changes:

```bash
python3 "${CLAUDE_PLUGIN_ROOT}/scripts/garden.py" task --data "${CLAUDE_PLUGIN_DATA}" --session "${CLAUDE_SESSION_ID}" "Fixing the login page"
```

- Under six plain words. No names of people, secrets or private details: the garden may be on a shared screen.
- `--step 2 --steps 4` shows progress on a long task. `--skill build`, `fix` or `research` picks the gardener's tool.
- `--waiting "your OK on the plan"` holds up a yellow lantern. Use it when you end your turn needing something from the user. The next message clears it.
- Don't announce this to the user. If the command fails, carry on without it.

## The board

Pipe JSON in. It shows on the open page at once.

```bash
python3 "${CLAUDE_PLUGIN_ROOT}/scripts/garden.py" board --data "${CLAUDE_PLUGIN_DATA}" <<'JSON'
{"title": "This week", "cards": [{"kind": "number", "title": "Steps done", "value": 24}]}
JSON
```

| Card | Fields besides `kind` and `title` |
|---|---|
| `number` | `value`, `unit`, `note` |
| `bars`, `pie` | `rows`: `[["Name", 5], ...]`, `unit` |
| `line` | `points`: `[["2026-01-01", 3], ...]`, or up to 3 `series`: `[{"name": "A", "points": [...]}]` |
| `table` | `columns`, `rows` |
| `note` | `text`, up to 1500 characters. A whole draft goes in one note |
| `steps` | `items`: `[{"text": "First", "done": true}, "Second"]` |

- 1 to 3 cards, 6 at most, few words. Only real numbers.
- `"do": "add"` keeps what is there. `{"do": "point", "card": 2}` frames one card. `{"do": "clear"}` empties the board: do that when you are done talking about it.
- Cards are saved so they survive a restart. Add `"private": true` for anything sensitive, such as money or health.

## If the user asks

Use the same command with one of these, each with `--data "${CLAUDE_PLUGIN_DATA}"`:

- Open the garden: `open`
- Rename a bed: `bed --data ... "old name" "New name"`
- Another port: `port --data ... 8888`
- Hide a folder, or hide task names: edit `settings.json` in `${CLAUDE_PLUGIN_DATA}`, for example `{"hide": ["folder-name"], "hide_task_names": true}`. Keep what is already in it.

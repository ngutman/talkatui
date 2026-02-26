# talkatui

WWE-style live commentary for Claude Code and Codex sessions in a terminal UI.

## What it does

- Discovers active sessions from:
  - `~/.claude/projects/*.jsonl`
  - `~/.codex/sessions/YYYY/MM/DD/*.jsonl`
- Tails events live and generates commentary.
- Shows session list, live commentary feed, hype/chaos scoreboard, and session insights.
- Optional ElevenLabs voice playback.
- Startup health checks for missing keys and missing session sources.

## Requirements

- Node.js `>=20`
- A terminal that supports interactive TUI apps
- At least one running session source (Claude Code and/or Codex)

## Install

### Run from source

```bash
git clone git@github.com:vignesh07/talkatui.git
cd talkatui
npm install
npm run build
npm start
```

### Global install (after publishing to npm)

```bash
npm install -g talkatui
talkatui
```

## APIs and keys

### Commentary provider keys

- `--provider anthropic` requires `ANTHROPIC_API_KEY`
- `--provider openai` requires `OPENAI_API_KEY`
- `--provider google` requires `GOOGLE_API_KEY`
- `--provider offline` requires no key (free mode)

### Voice key

- `--voice` requires `ELEVENLABS_API_KEY`

## Where to store API keys

Add to your shell profile:

```bash
# ~/.zshrc or ~/.bashrc
export ANTHROPIC_API_KEY="..."
export OPENAI_API_KEY="..."
export GOOGLE_API_KEY="..."
export ELEVENLABS_API_KEY="..."
```

Then reload:

```bash
source ~/.zshrc
```

## Free mode

No paid API is required if you run offline commentary and disable voice:

```bash
talkatui --provider offline
```

You still get:

- live session detection
- event tailing
- local rule-based commentary
- hype/chaos/streak and insights panels

## Common run commands

```bash
# default provider/model (anthropic)
talkatui

# free mode
talkatui --provider offline

# watch only codex
talkatui --source codex

# watch only one project
talkatui --project talkatui

# faster commentary bursts (every 5s)
talkatui --batch 5

# voice mode
talkatui --voice --provider anthropic
```

## Keybindings

- `q` quit
- `m` open model picker
- `p` pause/resume commentary generation
- `v` toggle voice
- `tab` / `↓` / `j` next session
- `↑` / `k` previous session

## Startup health check

On startup, talkatui shows warnings/errors for:

- missing provider API keys
- voice requested without ElevenLabs key
- no readable session source directories
- unknown provider values

If there are warnings, the app still runs and suggests fixes in the health bar.

## Release (manual)

1. Validate locally:

```bash
npm run lint
npm test
npm run build
```

2. Bump version:

```bash
npm version patch
```

3. Publish:

```bash
npm publish --access public
```

4. Push branch + tags:

```bash
git push origin main --follow-tags
```

## License

MIT

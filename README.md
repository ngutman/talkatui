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
- other `pi-ai` providers use their provider-specific auth (env key or OAuth)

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

## Provider/model discovery (pi-ai)

talkatui uses `@mariozechner/pi-ai` for provider/model resolution.

- Open the in-app model picker with `m`
- Browse across providers and model IDs known to pi-ai
- Recommended low-cost models are tagged in the picker
- You can also set provider/model directly via `--provider` and `--model`

For provider inventory outside the app:

```bash
npx @mariozechner/pi-ai list
```

## Running without paid keys

If the selected provider cannot authenticate (missing key/OAuth), talkatui keeps running and falls back to local templated commentary instead of crashing. This keeps the UI and observability pipeline usable, but commentary quality is reduced compared to live LLM output.

## Common run commands

```bash
# default provider/model (anthropic)
talkatui

# watch only codex
talkatui --source codex

# watch only one project
talkatui --project talkatui

# faster commentary bursts (every 5s)
talkatui --batch 5

# voice mode (requires ELEVENLABS_API_KEY)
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

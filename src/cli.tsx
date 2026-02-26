#!/usr/bin/env node
import React from 'react';
import { render } from 'ink';
import meow from 'meow';
import { App } from './app.js';
import { DEFAULT_PROVIDER, DEFAULT_MODEL } from './config/defaults.js';
import type { ScopeFilter, SessionSource } from './types/session.js';

const cli = meow(
  `
  Usage
    $ talkatui [options]

  Options
    -p, --provider     LLM provider for commentary: anthropic|openai|google|offline (default: anthropic)
    -m, --model        Model ID for commentary (default: claude-haiku-4-5-20251001)
    --project          Watch only sessions for this project name
    --session          Watch specific session ID (repeatable)
    --source           Watch only "claude" or "codex" sessions
    --voice            Enable ElevenLabs voice commentary
    --voice-id         ElevenLabs voice ID
    -b, --batch        Commentary batch interval in seconds (default: 10)
    -v, --version      Show version
    -h, --help         Show help

  Environment Variables
    ANTHROPIC_API_KEY      Needed for --provider anthropic
    OPENAI_API_KEY         Needed for --provider openai
    GOOGLE_API_KEY         Needed for --provider google
    ELEVENLABS_API_KEY     Required for --voice (ElevenLabs TTS)

  Keybindings
    q        Quit
    m        Open model picker
    p        Pause/resume commentary
    v        Toggle voice (requires ELEVENLABS_API_KEY)
    tab/↓/j  Next session
    ↑/k      Previous session

  Examples
    $ talkatui
    $ talkatui --provider offline
    $ talkatui --provider openai --model gpt-4o-mini
    $ talkatui --project babyshark
    $ ELEVENLABS_API_KEY=your_key talkatui --source claude --voice
`,
  {
    importMeta: import.meta,
    flags: {
      provider: { type: 'string', shortFlag: 'p', default: DEFAULT_PROVIDER },
      model: { type: 'string', shortFlag: 'm', default: DEFAULT_MODEL },
      project: { type: 'string' },
      session: { type: 'string', isMultiple: true },
      source: { type: 'string' },
      voice: { type: 'boolean', default: false },
      voiceId: { type: 'string' },
      batch: { type: 'number', shortFlag: 'b', default: 10 },
    },
  }
);

const scopeFilter: ScopeFilter = {};
if (cli.flags.project) {
  scopeFilter.projectName = cli.flags.project;
}
if (cli.flags.session && cli.flags.session.length > 0) {
  scopeFilter.sessionIds = cli.flags.session;
}
if (cli.flags.source === 'claude' || cli.flags.source === 'codex') {
  scopeFilter.source = cli.flags.source as SessionSource;
}

const batchSeconds = Number.isFinite(cli.flags.batch) && cli.flags.batch > 0
  ? cli.flags.batch
  : 10;
const batchIntervalMs = Math.round(batchSeconds * 1000);

render(
  <App
    provider={cli.flags.provider}
    model={cli.flags.model}
    voice={cli.flags.voice}
    voiceId={cli.flags.voiceId}
    scopeFilter={scopeFilter}
    batchIntervalMs={batchIntervalMs}
  />
);

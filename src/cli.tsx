#!/usr/bin/env node
import React from 'react';
import { render } from 'ink';
import meow from 'meow';
import { App } from './app.js';
import { DEFAULT_PROVIDER, DEFAULT_MODEL, DEFAULT_AUTH_FILE } from './config/defaults.js';
import type { ScopeFilter, SessionSource } from './types/session.js';
import type { VoiceTier } from './core/voice-engine.js';

const cli = meow(
  `
  Usage
    $ talkatui [options]

  Options
    -p, --provider     LLM provider for commentary (pi-ai provider ID, default: anthropic)
    -m, --model        Model ID for commentary (default: claude-haiku-4-5-20251001)
    --project          Watch only sessions for this project name
    --session          Watch specific session ID (repeatable)
    --source           Watch only "claude", "codex", or "pi" sessions
    --voice            Enable ElevenLabs voice commentary
    --voice-tier       Voice preset tier: "paid" or "free" (default: paid)
    --voice-id         ElevenLabs voice ID
    --auth-file        OAuth credentials file path (default: ~/.pi/agent/auth.json)
    -b, --batch        Commentary batch interval in seconds (default: 10)
    -v, --version      Show version
    -h, --help         Show help

  Environment Variables
    ANTHROPIC_API_KEY      Needed for --provider anthropic
    OPENAI_API_KEY         Needed for --provider openai
    GEMINI_API_KEY         Needed for --provider google
    ELEVENLABS_API_KEY     Required for --voice (ElevenLabs TTS)
    TALKATUI_AUTH_FILE     Optional OAuth auth.json path override

  Keybindings
    q        Quit
    m        Open model picker
    p        Pause/resume commentary
    v        Toggle voice (requires ELEVENLABS_API_KEY)
    tab/↓/j  Next session
    ↑/k      Previous session

  Examples
    $ talkatui
    $ talkatui --provider openai --model gpt-4o-mini
    $ talkatui --voice --voice-tier free
    $ talkatui --project babyshark
    $ talkatui --source pi
    $ talkatui --provider openai-codex --auth-file ~/.pi/agent/auth.json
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
      voiceTier: { type: 'string', default: 'paid' },
      voiceId: { type: 'string' },
      authFile: { type: 'string', default: DEFAULT_AUTH_FILE },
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
if (cli.flags.source === 'claude' || cli.flags.source === 'codex' || cli.flags.source === 'pi') {
  scopeFilter.source = cli.flags.source as SessionSource;
}

const batchSeconds = Number.isFinite(cli.flags.batch) && cli.flags.batch > 0
  ? cli.flags.batch
  : 10;
const batchIntervalMs = Math.round(batchSeconds * 1000);
const voiceTier: VoiceTier = cli.flags.voiceTier === 'free' ? 'free' : 'paid';

render(
  <App
    provider={cli.flags.provider}
    model={cli.flags.model}
    voice={cli.flags.voice}
    voiceTier={voiceTier}
    voiceId={cli.flags.voiceId}
    authFile={cli.flags.authFile}
    scopeFilter={scopeFilter}
    batchIntervalMs={batchIntervalMs}
  />
);

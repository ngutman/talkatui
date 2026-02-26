import * as fs from 'node:fs';
import * as path from 'node:path';
import { getEnvApiKey, getProviders } from '@mariozechner/pi-ai';
import { CLAUDE_DIR, CODEX_DIR, PI_DIR } from '../config/defaults.js';
import { hasOAuthCredentialsForProvider } from './oauth-auth-store.js';
import type { ScopeFilter } from '../types/session.js';

export type StartupIssueLevel = 'warning' | 'error';

export interface StartupIssue {
  level: StartupIssueLevel;
  message: string;
  fix: string;
}

export interface StartupHealthReport {
  issues: StartupIssue[];
  hasErrors: boolean;
}

interface StartupHealthInput {
  provider: string;
  voiceRequested: boolean;
  scopeFilter: ScopeFilter;
  authFile?: string;
}

function hasReadableDir(dirPath: string): boolean {
  try {
    fs.accessSync(dirPath, fs.constants.R_OK);
    return fs.statSync(dirPath).isDirectory();
  } catch {
    return false;
  }
}

export function getStartupHealthReport(input: StartupHealthInput): StartupHealthReport {
  const issues: StartupIssue[] = [];
  const provider = input.provider.trim().toLowerCase();
  const knownProviders = new Set(getProviders());
  const providerIsKnown = knownProviders.has(provider as never);

  if (!providerIsKnown) {
    issues.push({
      level: 'warning',
      message: `Provider "${input.provider}" is not in pi-ai's known provider list.`,
      fix: 'Use a provider from the model picker or a custom provider configured via pi-ai.',
    });
  }

  const providerApiKey = getEnvApiKey(provider);
  const hasOAuthCredentials = providerIsKnown
    ? hasOAuthCredentialsForProvider(provider, input.authFile)
    : false;

  if (providerIsKnown && !providerApiKey && !hasOAuthCredentials) {
    issues.push({
      level: 'warning',
      message: `No API key or OAuth credentials found for provider "${provider}".`,
      fix: `Set the provider key (for example OPENAI_API_KEY) or run "npx @mariozechner/pi-ai login <provider>" for OAuth-capable providers.`,
    });
  }

  if (input.voiceRequested && !process.env['ELEVENLABS_API_KEY']) {
    issues.push({
      level: 'warning',
      message: 'Voice requested but ELEVENLABS_API_KEY is not set.',
      fix: 'Set ELEVENLABS_API_KEY or disable --voice.',
    });
  }

  const claudeSessionsDir = path.join(CLAUDE_DIR, 'projects');
  const codexSessionsDir = path.join(CODEX_DIR, 'sessions');
  const piSessionsDir = path.join(PI_DIR, 'agent', 'sessions');
  const claudeAvailable = hasReadableDir(claudeSessionsDir);
  const codexAvailable = hasReadableDir(codexSessionsDir);
  const piAvailable = hasReadableDir(piSessionsDir);

  if (input.scopeFilter.source === 'claude' && !claudeAvailable) {
    issues.push({
      level: 'warning',
      message: `Claude sessions dir not found: ${claudeSessionsDir}`,
      fix: 'Start a Claude Code session or use --source codex/pi.',
    });
  }

  if (input.scopeFilter.source === 'codex' && !codexAvailable) {
    issues.push({
      level: 'warning',
      message: `Codex sessions dir not found: ${codexSessionsDir}`,
      fix: 'Start a Codex session or use --source claude/pi.',
    });
  }

  if (input.scopeFilter.source === 'pi' && !piAvailable) {
    issues.push({
      level: 'warning',
      message: `Pi sessions dir not found: ${piSessionsDir}`,
      fix: 'Start a Pi session or use --source claude/codex.',
    });
  }

  if (!input.scopeFilter.source && !claudeAvailable && !codexAvailable && !piAvailable) {
    issues.push({
      level: 'warning',
      message: 'No session sources detected (~/.claude/projects, ~/.codex/sessions, or ~/.pi/agent/sessions).',
      fix: 'Start Claude Code, Codex, or Pi, then relaunch talkatui.',
    });
  }

  return {
    issues,
    hasErrors: issues.some((i) => i.level === 'error'),
  };
}

import * as fs from 'node:fs';
import * as path from 'node:path';
import { CLAUDE_DIR, CODEX_DIR } from '../config/defaults.js';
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
}

function hasReadableDir(dirPath: string): boolean {
  try {
    fs.accessSync(dirPath, fs.constants.R_OK);
    return fs.statSync(dirPath).isDirectory();
  } catch {
    return false;
  }
}

function requiredApiKeyForProvider(provider: string): string | null {
  switch (provider) {
    case 'anthropic':
      return 'ANTHROPIC_API_KEY';
    case 'openai':
      return 'OPENAI_API_KEY';
    case 'google':
      return 'GOOGLE_API_KEY';
    case 'offline':
      return null;
    default:
      return null;
  }
}

export function getStartupHealthReport(input: StartupHealthInput): StartupHealthReport {
  const issues: StartupIssue[] = [];
  const provider = input.provider.trim().toLowerCase();
  const providerKey = requiredApiKeyForProvider(provider);

  if (provider !== 'offline' && providerKey === null) {
    issues.push({
      level: 'error',
      message: `Unknown provider "${input.provider}".`,
      fix: 'Use --provider anthropic|openai|google|offline.',
    });
  }

  if (providerKey && !process.env[providerKey]) {
    issues.push({
      level: 'warning',
      message: `${providerKey} is not set.`,
      fix: `Set ${providerKey} or run with --provider offline for free mode.`,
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
  const claudeAvailable = hasReadableDir(claudeSessionsDir);
  const codexAvailable = hasReadableDir(codexSessionsDir);

  if (input.scopeFilter.source === 'claude' && !claudeAvailable) {
    issues.push({
      level: 'warning',
      message: `Claude sessions dir not found: ${claudeSessionsDir}`,
      fix: 'Start a Claude Code session or use --source codex.',
    });
  }

  if (input.scopeFilter.source === 'codex' && !codexAvailable) {
    issues.push({
      level: 'warning',
      message: `Codex sessions dir not found: ${codexSessionsDir}`,
      fix: 'Start a Codex session or use --source claude.',
    });
  }

  if (!input.scopeFilter.source && !claudeAvailable && !codexAvailable) {
    issues.push({
      level: 'warning',
      message: 'No session sources detected (~/.claude/projects or ~/.codex/sessions).',
      fix: 'Start Claude Code or Codex, then relaunch talkatui.',
    });
  }

  return {
    issues,
    hasErrors: issues.some((i) => i.level === 'error'),
  };
}


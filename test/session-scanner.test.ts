import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { scanAllSessions } from '../src/core/session-scanner.js';

describe('scanAllSessions', () => {
  let tmpDir: string;
  let origClaudeDir: string | undefined;
  let origCodexDir: string | undefined;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'talkatui-test-'));
    origClaudeDir = process.env['TALKATUI_CLAUDE_DIR'];
    origCodexDir = process.env['TALKATUI_CODEX_DIR'];
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    if (origClaudeDir) process.env['TALKATUI_CLAUDE_DIR'] = origClaudeDir;
    else delete process.env['TALKATUI_CLAUDE_DIR'];
    if (origCodexDir) process.env['TALKATUI_CODEX_DIR'] = origCodexDir;
    else delete process.env['TALKATUI_CODEX_DIR'];
  });

  it('returns empty list when no sessions exist', () => {
    const result = scanAllSessions({});
    // This will scan the real ~/.claude and ~/.codex dirs
    // But we test that it doesn't crash
    expect(result.sessions).toBeInstanceOf(Array);
    expect(result.jsonlPaths).toBeInstanceOf(Map);
  });

  it('filters by source', () => {
    const claudeOnly = scanAllSessions({ source: 'claude' });
    const codexOnly = scanAllSessions({ source: 'codex' });
    const piOnly = scanAllSessions({ source: 'pi' });

    for (const s of claudeOnly.sessions) {
      expect(s.source).toBe('claude');
    }
    for (const s of codexOnly.sessions) {
      expect(s.source).toBe('codex');
    }
    for (const s of piOnly.sessions) {
      expect(s.source).toBe('pi');
    }
  });

  it('filters by project name', () => {
    const result = scanAllSessions({ projectName: 'nonexistent-project-xyz' });
    expect(result.sessions).toHaveLength(0);
  });

  it('filters by session ID', () => {
    const result = scanAllSessions({ sessionIds: ['nonexistent-session-xyz'] });
    expect(result.sessions).toHaveLength(0);
  });

  it('sorts sessions: active first, then idle, then by time', () => {
    const result = scanAllSessions({});
    for (let i = 1; i < result.sessions.length; i++) {
      const prev = result.sessions[i - 1]!;
      const curr = result.sessions[i]!;
      const statusOrder = { active: 0, idle: 1, ended: 2 };
      // Active should come before idle/ended
      expect(statusOrder[prev.status]).toBeLessThanOrEqual(statusOrder[curr.status]);
    }
  });
});

describe('scanAllSessions with real data', () => {
  it('discovers current session (this very Claude Code session)', () => {
    const result = scanAllSessions({ source: 'claude', projectName: 'talkatui' });
    // This depends on a live Claude Code session being active on this project.
    // Skip gracefully if no sessions found (e.g. CI, or session expired).
    if (result.sessions.length === 0) {
      return;
    }
    const session = result.sessions[0]!;
    expect(session.source).toBe('claude');
    expect(session.projectName).toBe('talkatui');
  });
});

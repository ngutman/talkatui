import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { getStartupHealthReport } from '../src/core/startup-health.js';

describe('startup health oauth detection', () => {
  let tmpDir: string;
  let prevAnthropicApiKey: string | undefined;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'talkatui-health-test-'));
    prevAnthropicApiKey = process.env['ANTHROPIC_API_KEY'];
    delete process.env['ANTHROPIC_API_KEY'];
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    if (prevAnthropicApiKey !== undefined) {
      process.env['ANTHROPIC_API_KEY'] = prevAnthropicApiKey;
    } else {
      delete process.env['ANTHROPIC_API_KEY'];
    }
  });

  it('warns when env key and oauth credentials are both missing', () => {
    const report = getStartupHealthReport({
      provider: 'anthropic',
      voiceRequested: false,
      scopeFilter: { source: 'claude' },
      authFile: path.join(tmpDir, 'missing-auth.json'),
    });

    const hasProviderWarning = report.issues.some((i) =>
      i.message.includes('No API key or OAuth credentials found for provider "anthropic".')
    );

    expect(hasProviderWarning).toBe(true);
  });

  it('does not warn when oauth credentials exist in auth file', () => {
    const authFile = path.join(tmpDir, 'auth.json');
    fs.writeFileSync(authFile, JSON.stringify({
      anthropic: {
        type: 'oauth',
        access: 'oauth-access',
        refresh: 'oauth-refresh',
        expires: Date.now() + 3600_000,
      },
    }), 'utf-8');

    const report = getStartupHealthReport({
      provider: 'anthropic',
      voiceRequested: false,
      scopeFilter: { source: 'claude' },
      authFile,
    });

    const hasProviderWarning = report.issues.some((i) =>
      i.message.includes('No API key or OAuth credentials found for provider "anthropic".')
    );

    expect(hasProviderWarning).toBe(false);
  });
});

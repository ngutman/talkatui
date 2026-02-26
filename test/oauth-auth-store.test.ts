import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  hasOAuthCredentialsForProvider,
  resolveAuthFilePath,
  resolveOAuthApiKeyForProvider,
} from '../src/core/oauth-auth-store.js';

describe('oauth-auth-store', () => {
  let tmpDir: string;
  let prevAuthFileEnv: string | undefined;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'talkatui-auth-test-'));
    prevAuthFileEnv = process.env['TALKATUI_AUTH_FILE'];
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    if (prevAuthFileEnv !== undefined) {
      process.env['TALKATUI_AUTH_FILE'] = prevAuthFileEnv;
    } else {
      delete process.env['TALKATUI_AUTH_FILE'];
    }
  });

  it('resolves auth file path from env override', () => {
    const authPath = path.join(tmpDir, 'oauth.json');
    process.env['TALKATUI_AUTH_FILE'] = authPath;

    expect(resolveAuthFilePath()).toBe(path.resolve(authPath));
  });

  it('detects wrapped oauth credentials by provider', () => {
    const authPath = path.join(tmpDir, 'auth.json');
    fs.writeFileSync(authPath, JSON.stringify({
      anthropic: {
        type: 'oauth',
        access: 'a1',
        refresh: 'r1',
        expires: Date.now() + 3600_000,
      },
    }), 'utf-8');

    expect(hasOAuthCredentialsForProvider('anthropic', authPath)).toBe(true);
    expect(hasOAuthCredentialsForProvider('openai-codex', authPath)).toBe(false);
  });

  it('refreshes and persists updated oauth credentials', async () => {
    const authPath = path.join(tmpDir, 'auth.json');
    fs.writeFileSync(authPath, JSON.stringify({
      'openai-codex': {
        type: 'oauth',
        access: 'old-access',
        refresh: 'old-refresh',
        expires: Date.now() - 1000,
      },
    }), 'utf-8');

    const apiKey = await resolveOAuthApiKeyForProvider(
      'openai-codex',
      authPath,
      async (provider, credentials) => {
        expect(provider).toBe('openai-codex');
        expect(credentials['openai-codex']?.access).toBe('old-access');

        return {
          apiKey: 'fresh-api-key',
          newCredentials: {
            access: 'new-access',
            refresh: 'new-refresh',
            expires: Date.now() + 3600_000,
          },
        };
      },
    );

    expect(apiKey).toBe('fresh-api-key');

    const saved = JSON.parse(fs.readFileSync(authPath, 'utf-8')) as Record<string, unknown>;
    const entry = saved['openai-codex'] as Record<string, unknown>;
    expect(entry['type']).toBe('oauth');
    expect(entry['access']).toBe('new-access');
    expect(entry['refresh']).toBe('new-refresh');
  });
});

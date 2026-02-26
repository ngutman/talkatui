import { describe, it, expect } from 'vitest';
import { classifyClaudeLine } from '../src/core/claude-classifier.js';
import { classifyCodexLine } from '../src/core/codex-classifier.js';
import { classifyPiLine } from '../src/core/pi-classifier.js';
import { classifyLine, activityFromEvent } from '../src/core/event-classifier.js';

describe('classifyClaudeLine', () => {
  it('returns null for malformed JSON', () => {
    expect(classifyClaudeLine('not json')).toBeNull();
  });

  it('returns null for file-history-snapshot', () => {
    const line = JSON.stringify({ type: 'file-history-snapshot', timestamp: '2026-01-01T00:00:00Z' });
    expect(classifyClaudeLine(line)).toBeNull();
  });

  it('classifies user messages', () => {
    const line = JSON.stringify({
      type: 'user',
      timestamp: '2026-01-01T00:00:00Z',
      message: { role: 'user', content: 'Fix the bug in auth.ts' },
    });
    const event = classifyClaudeLine(line);
    expect(event).not.toBeNull();
    expect(event!.kind).toBe('user_prompt');
    if (event!.kind === 'user_prompt') {
      expect(event!.summary).toBe('Fix the bug in auth.ts');
    }
  });

  it('classifies assistant tool_use', () => {
    const line = JSON.stringify({
      type: 'assistant',
      timestamp: '2026-01-01T00:00:00Z',
      message: {
        role: 'assistant',
        model: 'claude-opus-4-6',
        content: [
          { type: 'tool_use', name: 'Read', input: { file_path: '/src/app.ts' } },
        ],
      },
    });
    const event = classifyClaudeLine(line);
    expect(event).not.toBeNull();
    expect(event!.kind).toBe('tool_call');
    if (event!.kind === 'tool_call') {
      expect(event!.tool).toBe('Read');
      expect(event!.target).toBe('/src/app.ts');
    }
  });

  it('classifies assistant text responses', () => {
    const line = JSON.stringify({
      type: 'assistant',
      timestamp: '2026-01-01T00:00:00Z',
      message: {
        role: 'assistant',
        content: [{ type: 'text', text: 'Here is the fix...' }],
      },
    });
    const event = classifyClaudeLine(line);
    expect(event).not.toBeNull();
    expect(event!.kind).toBe('assistant_text');
  });

  it('classifies bash_progress events', () => {
    const line = JSON.stringify({
      type: 'progress',
      timestamp: '2026-01-01T00:00:00Z',
      data: { type: 'bash_progress', command: 'npm test', elapsedTimeSeconds: 5 },
    });
    const event = classifyClaudeLine(line);
    expect(event).not.toBeNull();
    expect(event!.kind).toBe('bash_running');
    if (event!.kind === 'bash_running') {
      expect(event!.command).toBe('npm test');
      expect(event!.elapsedSeconds).toBe(5);
    }
  });

  it('classifies turn_response system events', () => {
    const line = JSON.stringify({
      type: 'system',
      subtype: 'turn_response',
      timestamp: '2026-01-01T00:00:00Z',
      durationMs: 12345,
    });
    const event = classifyClaudeLine(line);
    expect(event).not.toBeNull();
    expect(event!.kind).toBe('turn_complete');
    if (event!.kind === 'turn_complete') {
      expect(event!.durationMs).toBe(12345);
    }
  });

  it('extracts Bash command target', () => {
    const line = JSON.stringify({
      type: 'assistant',
      timestamp: '2026-01-01T00:00:00Z',
      message: {
        role: 'assistant',
        content: [{ type: 'tool_use', name: 'Bash', input: { command: 'git status' } }],
      },
    });
    const event = classifyClaudeLine(line);
    expect(event!.kind).toBe('tool_call');
    if (event!.kind === 'tool_call') {
      expect(event!.target).toBe('git status');
    }
  });
});

describe('classifyCodexLine', () => {
  it('returns null for malformed JSON', () => {
    expect(classifyCodexLine('not json')).toBeNull();
  });

  it('classifies session_meta', () => {
    const line = JSON.stringify({
      timestamp: '2026-01-01T00:00:00Z',
      type: 'session_meta',
      payload: {
        id: 'test-id',
        cwd: '/Users/vignesh/myproject',
        git: { branch: 'main' },
      },
    });
    const event = classifyCodexLine(line);
    expect(event).not.toBeNull();
    expect(event!.kind).toBe('session_started');
  });

  it('classifies user_message event_msg', () => {
    const line = JSON.stringify({
      timestamp: '2026-01-01T00:00:00Z',
      type: 'event_msg',
      payload: {
        type: 'user_message',
        message: 'what do you think about this?',
      },
    });
    const event = classifyCodexLine(line);
    expect(event).not.toBeNull();
    expect(event!.kind).toBe('user_prompt');
    if (event!.kind === 'user_prompt') {
      expect(event!.summary).toBe('what do you think about this?');
    }
  });

  it('classifies function_call', () => {
    const line = JSON.stringify({
      timestamp: '2026-01-01T00:00:00Z',
      type: 'response_item',
      payload: {
        type: 'function_call',
        name: 'shell',
        arguments: '{"command": "ls -la"}',
      },
    });
    const event = classifyCodexLine(line);
    expect(event).not.toBeNull();
    expect(event!.kind).toBe('tool_call');
    if (event!.kind === 'tool_call') {
      expect(event!.tool).toBe('shell');
      expect(event!.target).toBe('ls -la');
    }
  });

  it('skips environment_context user messages', () => {
    const line = JSON.stringify({
      timestamp: '2026-01-01T00:00:00Z',
      type: 'response_item',
      payload: {
        type: 'message',
        role: 'user',
        content: [{ type: 'input_text', text: '<environment_context>\n<cwd>/foo</cwd>\n</environment_context>' }],
      },
    });
    const event = classifyCodexLine(line);
    expect(event).toBeNull();
  });

  it('skips token_count events', () => {
    const line = JSON.stringify({
      timestamp: '2026-01-01T00:00:00Z',
      type: 'token_count',
      payload: { input: 100, output: 50 },
    });
    expect(classifyCodexLine(line)).toBeNull();
  });

  it('classifies function_call_output using exit_code metadata', () => {
    const call = JSON.stringify({
      timestamp: '2026-01-01T00:00:00Z',
      type: 'response_item',
      payload: {
        type: 'function_call',
        name: 'shell_command',
        call_id: 'call_123',
        arguments: '{"command":"npm run lint"}',
      },
    });
    classifyCodexLine(call);

    const output = JSON.stringify({
      timestamp: '2026-01-01T00:00:01Z',
      type: 'response_item',
      payload: {
        type: 'function_call_output',
        call_id: 'call_123',
        output: JSON.stringify({
          output: 'Exit code: 1',
          metadata: { exit_code: 1 },
        }),
      },
    });
    const event = classifyCodexLine(output);
    expect(event).not.toBeNull();
    expect(event!.kind).toBe('tool_result_error');
    if (event!.kind === 'tool_result_error') {
      expect(event.tool).toBe('shell_command');
    }
  });

  it('does not false-positive on success output containing "failed"', () => {
    const output = JSON.stringify({
      timestamp: '2026-01-01T00:00:01Z',
      type: 'response_item',
      payload: {
        type: 'function_call_output',
        call_id: 'call_unknown',
        output: JSON.stringify({
          output: '0 tests failed, all checks passed',
          metadata: { exit_code: 0 },
        }),
      },
    });
    const event = classifyCodexLine(output);
    expect(event).not.toBeNull();
    expect(event!.kind).toBe('tool_result_ok');
  });
});

describe('classifyPiLine', () => {
  it('returns null for malformed JSON', () => {
    expect(classifyPiLine('not json')).toBeNull();
  });

  it('classifies session start records', () => {
    const line = JSON.stringify({
      type: 'session',
      timestamp: '2026-01-01T00:00:00Z',
      cwd: '/Users/vignesh/myproject',
    });
    const event = classifyPiLine(line);
    expect(event).not.toBeNull();
    expect(event!.kind).toBe('session_started');
  });

  it('classifies assistant tool calls', () => {
    const line = JSON.stringify({
      type: 'message',
      timestamp: '2026-01-01T00:00:00Z',
      message: {
        role: 'assistant',
        content: [{ type: 'toolCall', name: 'bash', arguments: { command: 'ls -la' } }],
      },
    });
    const event = classifyPiLine(line);
    expect(event).not.toBeNull();
    expect(event!.kind).toBe('tool_call');
    if (event!.kind === 'tool_call') {
      expect(event.tool).toBe('bash');
      expect(event.target).toBe('ls -la');
    }
  });

  it('classifies tool results by isError flag', () => {
    const okLine = JSON.stringify({
      type: 'message',
      timestamp: '2026-01-01T00:00:00Z',
      message: {
        role: 'toolResult',
        toolName: 'read',
        isError: false,
        content: [{ type: 'text', text: 'ok' }],
      },
    });
    const okEvent = classifyPiLine(okLine);
    expect(okEvent!.kind).toBe('tool_result_ok');

    const errLine = JSON.stringify({
      type: 'message',
      timestamp: '2026-01-01T00:00:00Z',
      message: {
        role: 'toolResult',
        toolName: 'bash',
        isError: true,
        content: [{ type: 'text', text: 'failed' }],
      },
    });
    const errEvent = classifyPiLine(errLine);
    expect(errEvent!.kind).toBe('tool_result_error');
  });

  it('classifies bashExecution messages', () => {
    const line = JSON.stringify({
      type: 'message',
      timestamp: '2026-01-01T00:00:00Z',
      message: {
        role: 'bashExecution',
        command: 'npm test',
        exitCode: 1,
      },
    });
    const event = classifyPiLine(line);
    expect(event).not.toBeNull();
    expect(event!.kind).toBe('bash_complete');
    if (event!.kind === 'bash_complete') {
      expect(event.exitCode).toBe(1);
      expect(event.command).toBe('npm test');
    }
  });
});

describe('classifyLine', () => {
  it('routes to claude classifier', () => {
    const line = JSON.stringify({
      type: 'user',
      timestamp: '2026-01-01T00:00:00Z',
      message: { role: 'user', content: 'Hello' },
    });
    const event = classifyLine(line, 'claude');
    expect(event!.kind).toBe('user_prompt');
  });

  it('routes to codex classifier', () => {
    const line = JSON.stringify({
      timestamp: '2026-01-01T00:00:00Z',
      type: 'event_msg',
      payload: { type: 'user_message', message: 'Hello' },
    });
    const event = classifyLine(line, 'codex');
    expect(event!.kind).toBe('user_prompt');
  });

  it('routes to pi classifier', () => {
    const line = JSON.stringify({
      type: 'message',
      timestamp: '2026-01-01T00:00:00Z',
      message: {
        role: 'assistant',
        content: [{ type: 'toolCall', name: 'read', arguments: { path: 'README.md' } }],
      },
    });
    const event = classifyLine(line, 'pi');
    expect(event!.kind).toBe('tool_call');
  });
});

describe('activityFromEvent', () => {
  it('describes tool_call events', () => {
    const result = activityFromEvent({ kind: 'tool_call', tool: 'Read', target: '/src/app.ts', ts: '' });
    expect(result).toBe('Read: /src/app.ts');
  });

  it('describes bash_running events', () => {
    const result = activityFromEvent({ kind: 'bash_running', command: 'npm test', elapsedSeconds: 3, ts: '' });
    expect(result).toBe('Running: npm test');
  });

  it('describes turn_complete events', () => {
    const result = activityFromEvent({ kind: 'turn_complete', durationMs: 5000, ts: '' });
    expect(result).toBe('Turn complete (5.0s)');
  });

  it('uses fallback tool label when tool is missing', () => {
    const result = activityFromEvent({ kind: 'tool_result_error', tool: '', error: 'oops', ts: '' });
    expect(result).toBe('Tool FAILED');
  });
});

import { describe, it, expect } from 'vitest';
import { buildUserPrompt, inferTone, formatEvent } from '../src/core/commentary-engine.js';
import type { SessionEvent } from '../src/types/events.js';

describe('buildUserPrompt', () => {
  it('includes project name', () => {
    const events: SessionEvent[] = [
      { kind: 'tool_call', tool: 'Read', target: '/src/app.ts', ts: '' },
    ];
    const prompt = buildUserPrompt('babyshark', events, []);
    expect(prompt).toContain('babyshark');
  });

  it('formats events as bullet points', () => {
    const events: SessionEvent[] = [
      { kind: 'tool_call', tool: 'Bash', target: 'npm test', ts: '' },
      { kind: 'tool_result_error', tool: 'Bash', error: 'Tests failed', ts: '' },
    ];
    const prompt = buildUserPrompt('myproject', events, []);
    expect(prompt).toContain('Agent used tool: Bash');
    expect(prompt).toContain('TOOL FAILED');
  });

  it('includes recent commentary for continuity', () => {
    const events: SessionEvent[] = [
      { kind: 'assistant_text', preview: 'Let me fix that...', ts: '' },
    ];
    const recentCommentary = [
      'AND WE ARE OFF!',
      'This is getting intense!',
    ];
    const prompt = buildUserPrompt('myproject', events, recentCommentary);
    expect(prompt).toContain('AND WE ARE OFF!');
    expect(prompt).toContain('This is getting intense!');
  });
});

describe('inferTone', () => {
  it('returns panic for error events', () => {
    const events: SessionEvent[] = [
      { kind: 'tool_result_error', tool: 'Bash', error: 'fail', ts: '' },
    ];
    expect(inferTone(events, 'OH NO!')).toBe('panic');
  });

  it('returns hype for session_started', () => {
    const events: SessionEvent[] = [
      { kind: 'session_started', project: 'foo', branch: 'main', model: 'gpt-4', ts: '' },
    ];
    expect(inferTone(events, 'New challenger!')).toBe('hype');
  });

  it('returns shock for text with lots of caps', () => {
    const events: SessionEvent[] = [
      { kind: 'tool_call', tool: 'Read', target: 'file.ts', ts: '' },
    ];
    expect(inferTone(events, 'THEY DID WHAT?! THE ABSOLUTE MADLAD!')).toBe('shock');
  });

  it('returns sass for questioning/ellipsis text', () => {
    const events: SessionEvent[] = [
      { kind: 'tool_call', tool: 'Read', target: 'file.ts', ts: '' },
    ];
    expect(inferTone(events, 'Again with this file...?')).toBe('sass');
  });

  it('returns chill for calm text', () => {
    const events: SessionEvent[] = [
      { kind: 'tool_call', tool: 'Read', target: 'file.ts', ts: '' },
    ];
    expect(inferTone(events, 'Reading the file now.')).toBe('chill');
  });
});

describe('formatEvent', () => {
  it('formats tool_call events', () => {
    const result = formatEvent({ kind: 'tool_call', tool: 'Edit', target: '/src/main.rs', ts: '' });
    expect(result).toBe('- Agent used tool: Edit → /src/main.rs');
  });

  it('formats user_prompt events', () => {
    const result = formatEvent({ kind: 'user_prompt', summary: 'Fix the auth bug', ts: '' });
    expect(result).toBe('- User asked: "Fix the auth bug"');
  });

  it('formats turn_complete events', () => {
    const result = formatEvent({ kind: 'turn_complete', durationMs: 12000, ts: '' });
    expect(result).toBe('- Turn completed in 12.0s');
  });

  it('formats tool_result_error events', () => {
    const result = formatEvent({ kind: 'tool_result_error', tool: 'Bash', error: 'segfault', ts: '' });
    expect(result).toBe('- TOOL FAILED: segfault');
  });
});

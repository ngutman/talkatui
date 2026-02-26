import { describe, it, expect } from 'vitest';
import { applyEvent, applyTone, applyDecay, formatCombo } from '../src/core/score-calculator.js';
import { initialScoreState } from '../src/types/scores.js';
import type { ScoreState } from '../src/types/scores.js';
import type { SessionEvent } from '../src/types/events.js';

const NOW = 1000000;

describe('applyEvent', () => {
  it('session_started adds 15 hype', () => {
    const event: SessionEvent = { kind: 'session_started', project: 'test', branch: 'main', model: 'x', ts: '' };
    const state = applyEvent(initialScoreState(), event, NOW);
    expect(state.hype).toBe(15);
    expect(state.lastHypeTime).toBe(NOW);
  });

  it('tool_result_ok adds hype and increments streak and commands', () => {
    const event: SessionEvent = { kind: 'tool_result_ok', tool: 'Read', summary: 'ok', ts: '' };
    const state = applyEvent(initialScoreState(), event, NOW);
    expect(state.hype).toBe(3);
    expect(state.streak).toBe(1);
    expect(state.commands).toBe(1);
  });

  it('tool_result_error adds chaos, resets streak, increments errors', () => {
    const start: ScoreState = { ...initialScoreState(), streak: 5 };
    const event: SessionEvent = { kind: 'tool_result_error', tool: 'Bash', error: 'fail', ts: '' };
    const state = applyEvent(start, event, NOW);
    expect(state.chaos).toBe(20);
    expect(state.streak).toBe(0);
    expect(state.errors).toBe(1);
  });

  it('tool_rejected adds 25 chaos and resets streak', () => {
    const start: ScoreState = { ...initialScoreState(), streak: 3 };
    const event: SessionEvent = { kind: 'tool_rejected', tool: 'Write', ts: '' };
    const state = applyEvent(start, event, NOW);
    expect(state.chaos).toBe(25);
    expect(state.streak).toBe(0);
    expect(state.errors).toBe(1);
  });

  it('bash_complete exit=0 adds hype and streak', () => {
    const event: SessionEvent = { kind: 'bash_complete', command: 'ls', exitCode: 0, ts: '' };
    const state = applyEvent(initialScoreState(), event, NOW);
    expect(state.hype).toBe(2);
    expect(state.streak).toBe(1);
    expect(state.commands).toBe(1);
  });

  it('bash_complete exit!=0 adds chaos and resets streak', () => {
    const start: ScoreState = { ...initialScoreState(), streak: 2 };
    const event: SessionEvent = { kind: 'bash_complete', command: 'fail', exitCode: 1, ts: '' };
    const state = applyEvent(start, event, NOW);
    expect(state.chaos).toBe(15);
    expect(state.streak).toBe(0);
    expect(state.errors).toBe(1);
  });

  it('file_written adds 5 hype, increments edits and streak', () => {
    const event: SessionEvent = { kind: 'file_written', path: '/a.ts', ts: '' };
    const state = applyEvent(initialScoreState(), event, NOW);
    expect(state.hype).toBe(5);
    expect(state.edits).toBe(1);
    expect(state.streak).toBe(1);
  });

  it('file_edited adds 3 hype, increments edits and streak', () => {
    const event: SessionEvent = { kind: 'file_edited', path: '/a.ts', ts: '' };
    const state = applyEvent(initialScoreState(), event, NOW);
    expect(state.hype).toBe(3);
    expect(state.edits).toBe(1);
    expect(state.streak).toBe(1);
  });

  it('context_health critical adds 10 chaos', () => {
    const event: SessionEvent = { kind: 'context_health', usedPercent: 95, status: 'critical', ts: '' };
    const state = applyEvent(initialScoreState(), event, NOW);
    expect(state.chaos).toBe(10);
  });

  it('context_health non-critical does nothing', () => {
    const event: SessionEvent = { kind: 'context_health', usedPercent: 50, status: 'ok', ts: '' };
    const state = applyEvent(initialScoreState(), event, NOW);
    expect(state.chaos).toBe(0);
  });

  it('streak multiplier 1.5x at 5+ streak', () => {
    const start: ScoreState = { ...initialScoreState(), streak: 5 };
    const event: SessionEvent = { kind: 'tool_result_ok', tool: 'Read', summary: 'ok', ts: '' };
    const state = applyEvent(start, event, NOW);
    // 3 * 1.5 = 4.5, clamped
    expect(state.hype).toBe(4.5);
    expect(state.streak).toBe(6);
  });

  it('streak multiplier 2x at 10+ streak', () => {
    const start: ScoreState = { ...initialScoreState(), streak: 10 };
    const event: SessionEvent = { kind: 'tool_result_ok', tool: 'Read', summary: 'ok', ts: '' };
    const state = applyEvent(start, event, NOW);
    // 3 * 2 = 6
    expect(state.hype).toBe(6);
    expect(state.streak).toBe(11);
  });

  it('tracks peakStreak', () => {
    let state = initialScoreState();
    const okEvent: SessionEvent = { kind: 'tool_result_ok', tool: 'R', summary: '', ts: '' };
    const errEvent: SessionEvent = { kind: 'tool_result_error', tool: 'R', error: '', ts: '' };

    // Build streak to 3
    for (let i = 0; i < 3; i++) {
      state = applyEvent(state, okEvent, NOW);
    }
    expect(state.peakStreak).toBe(3);

    // Error resets streak but not peak
    state = applyEvent(state, errEvent, NOW);
    expect(state.streak).toBe(0);
    expect(state.peakStreak).toBe(3);
  });

  it('clamps hype at 100', () => {
    let state: ScoreState = { ...initialScoreState(), hype: 98, streak: 10 };
    const event: SessionEvent = { kind: 'file_written', path: '/a.ts', ts: '' };
    // 5 * 2 = 10, 98 + 10 = 108 → clamped to 100
    state = applyEvent(state, event, NOW);
    expect(state.hype).toBe(100);
  });

  it('unknown events do not change state', () => {
    const event: SessionEvent = { kind: 'unknown', raw: 'stuff', ts: '' };
    const state = applyEvent(initialScoreState(), event, NOW);
    expect(state).toEqual(initialScoreState());
  });
});

describe('applyTone', () => {
  it('hype tone adds 8 hype', () => {
    const state = applyTone(initialScoreState(), 'hype', NOW);
    expect(state.hype).toBe(8);
  });

  it('shock tone adds 12 hype and 5 chaos', () => {
    const state = applyTone(initialScoreState(), 'shock', NOW);
    expect(state.hype).toBe(12);
    expect(state.chaos).toBe(5);
  });

  it('panic tone adds 15 chaos', () => {
    const state = applyTone(initialScoreState(), 'panic', NOW);
    expect(state.chaos).toBe(15);
    expect(state.hype).toBe(0);
  });

  it('sass and chill do nothing', () => {
    const s1 = applyTone(initialScoreState(), 'sass', NOW);
    const s2 = applyTone(initialScoreState(), 'chill', NOW);
    expect(s1).toEqual(initialScoreState());
    expect(s2).toEqual(initialScoreState());
  });
});

describe('applyDecay', () => {
  it('decays hype by 2/sec after 5s idle', () => {
    const state: ScoreState = { ...initialScoreState(), hype: 50, lastHypeTime: 0 };
    const result = applyDecay(state, 6000, 1);
    expect(result.hype).toBe(48);
  });

  it('does not decay hype within 5s idle window', () => {
    const state: ScoreState = { ...initialScoreState(), hype: 50, lastHypeTime: 0 };
    const result = applyDecay(state, 3000, 1);
    expect(result.hype).toBe(50);
  });

  it('decays chaos by 1/sec after 10s idle', () => {
    const state: ScoreState = { ...initialScoreState(), chaos: 30, lastChaosTime: 0 };
    const result = applyDecay(state, 11000, 1);
    expect(result.chaos).toBe(29);
  });

  it('does not decay chaos within 10s idle window', () => {
    const state: ScoreState = { ...initialScoreState(), chaos: 30, lastChaosTime: 0 };
    const result = applyDecay(state, 8000, 1);
    expect(result.chaos).toBe(30);
  });

  it('does not decay below 0', () => {
    const state: ScoreState = { ...initialScoreState(), hype: 1, lastHypeTime: 0 };
    const result = applyDecay(state, 6000, 5);
    expect(result.hype).toBe(0);
  });
});

describe('formatCombo', () => {
  it('returns empty for streak < 2', () => {
    expect(formatCombo(0)).toBe('');
    expect(formatCombo(1)).toBe('');
  });

  it('returns COMBO for 2-9', () => {
    expect(formatCombo(7)).toBe('x7 COMBO');
  });

  it('returns COMBO!! for 10-19', () => {
    expect(formatCombo(14)).toBe('x14 COMBO!!');
  });

  it('returns ULTRA COMBO for 20+', () => {
    expect(formatCombo(21)).toBe('x21 ULTRA COMBO');
  });
});

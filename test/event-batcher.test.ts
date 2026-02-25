import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { EventBatcher } from '../src/core/event-batcher.js';
import type { SessionEvent } from '../src/types/events.js';

describe('EventBatcher', () => {
  let batcher: EventBatcher;

  beforeEach(() => {
    vi.useFakeTimers();
    batcher = new EventBatcher(1000); // 1s batch interval for tests
  });

  afterEach(() => {
    batcher.destroy();
    vi.useRealTimers();
  });

  it('flushes after batch interval', () => {
    const callback = vi.fn();
    batcher.onFlush(callback);

    const event: SessionEvent = {
      kind: 'tool_call',
      tool: 'Read',
      target: '/src/app.ts',
      ts: '2026-01-01T00:00:00Z',
    };

    batcher.push('session-1', event);
    expect(callback).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1100);
    expect(callback).toHaveBeenCalledOnce();
    expect(callback).toHaveBeenCalledWith({
      sessionId: 'session-1',
      events: [event],
    });
  });

  it('flushes immediately for high-priority events', () => {
    const callback = vi.fn();
    batcher.onFlush(callback);

    const errorEvent: SessionEvent = {
      kind: 'tool_result_error',
      tool: 'Bash',
      error: 'Command failed',
      ts: '2026-01-01T00:00:00Z',
    };

    batcher.push('session-1', errorEvent);
    expect(callback).toHaveBeenCalledOnce();
  });

  it('queues when in-flight', () => {
    const callback = vi.fn();
    batcher.onFlush(callback);
    batcher.setInFlight(true);

    const event: SessionEvent = {
      kind: 'tool_result_error',
      tool: 'Bash',
      error: 'fail',
      ts: '2026-01-01T00:00:00Z',
    };

    batcher.push('session-1', event);
    // Immediate flush attempted but queued because in-flight
    expect(callback).not.toHaveBeenCalled();

    // Complete the in-flight request
    batcher.setInFlight(false);
    expect(callback).toHaveBeenCalledOnce();
  });

  it('collapses repetitive events', () => {
    const callback = vi.fn();
    batcher.onFlush(callback);

    // Push 5 identical Read events
    for (let i = 0; i < 5; i++) {
      batcher.push('session-1', {
        kind: 'tool_call',
        tool: 'Read',
        target: '/src/app.ts',
        ts: `2026-01-01T00:00:0${i}Z`,
      });
    }

    vi.advanceTimersByTime(1100);
    expect(callback).toHaveBeenCalledOnce();

    const batch = callback.mock.calls[0]![0];
    // Should be collapsed from 5 to 1 event
    expect(batch.events.length).toBeLessThan(5);
    expect(batch.events[0].target).toContain('x5');
  });

  it('batches events from different sessions separately', () => {
    const callback = vi.fn();
    batcher.onFlush(callback);

    batcher.push('session-1', {
      kind: 'tool_call', tool: 'Read', target: 'file1.ts', ts: '',
    });
    batcher.push('session-2', {
      kind: 'tool_call', tool: 'Write', target: 'file2.ts', ts: '',
    });

    vi.advanceTimersByTime(1100);
    expect(callback).toHaveBeenCalledTimes(2);

    const sessionIds = callback.mock.calls.map((c: unknown[]) => (c[0] as { sessionId: string }).sessionId);
    expect(sessionIds).toContain('session-1');
    expect(sessionIds).toContain('session-2');
  });
});

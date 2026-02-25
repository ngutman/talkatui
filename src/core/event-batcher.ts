import type { SessionEvent } from '../types/events.js';
import { TIMING } from '../config/defaults.js';

export interface BatchedEvents {
  sessionId: string;
  events: SessionEvent[];
}

type FlushCallback = (batch: BatchedEvents) => void;

/**
 * Buffers session events and flushes them periodically or on high-priority triggers.
 * Collapses repetitive events (e.g. multiple edits to the same file).
 */
export class EventBatcher {
  private buffers = new Map<string, SessionEvent[]>();
  private timers = new Map<string, NodeJS.Timeout>();
  private onFlushCallback: FlushCallback | null = null;
  private batchIntervalMs: number;
  private inFlight = false;
  private pending: BatchedEvents[] = [];

  constructor(batchIntervalMs?: number) {
    this.batchIntervalMs = batchIntervalMs ?? TIMING.batchIntervalMs;
  }

  onFlush(callback: FlushCallback): void {
    this.onFlushCallback = callback;
  }

  push(sessionId: string, event: SessionEvent): void {
    if (!this.buffers.has(sessionId)) {
      this.buffers.set(sessionId, []);
    }
    this.buffers.get(sessionId)!.push(event);

    // Immediate flush for high-priority events
    if (isHighPriority(event)) {
      this.flush(sessionId);
      return;
    }

    // Start a timer if not already running
    if (!this.timers.has(sessionId)) {
      const timer = setTimeout(() => {
        this.timers.delete(sessionId);
        this.flush(sessionId);
      }, this.batchIntervalMs);
      this.timers.set(sessionId, timer);
    }
  }

  setInFlight(value: boolean): void {
    this.inFlight = value;
    // Process queued batches when a request completes
    if (!value && this.pending.length > 0) {
      const next = this.pending.shift()!;
      this.onFlushCallback?.(next);
    }
  }

  private flush(sessionId: string): void {
    const events = this.buffers.get(sessionId);
    if (!events || events.length === 0) return;

    // Clear buffer and timer
    this.buffers.delete(sessionId);
    const timer = this.timers.get(sessionId);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(sessionId);
    }

    const collapsed = collapseEvents(events);
    const batch: BatchedEvents = { sessionId, events: collapsed };

    if (this.inFlight) {
      // Queue if an LLM request is already in flight
      // Replace existing pending for same session
      const idx = this.pending.findIndex((p) => p.sessionId === sessionId);
      if (idx >= 0) {
        this.pending[idx] = batch;
      } else {
        this.pending.push(batch);
      }
    } else {
      this.onFlushCallback?.(batch);
    }
  }

  destroy(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this.buffers.clear();
    this.pending = [];
  }
}

function isHighPriority(event: SessionEvent): boolean {
  return (
    event.kind === 'tool_result_error' ||
    event.kind === 'tool_rejected' ||
    event.kind === 'session_started' ||
    (event.kind === 'context_health' && event.status === 'critical')
  );
}

/**
 * Collapse repetitive events. E.g. 5 file edits to the same target
 * become a single event with a note.
 */
function collapseEvents(events: SessionEvent[]): SessionEvent[] {
  if (events.length <= 3) return events;

  const result: SessionEvent[] = [];
  let i = 0;

  while (i < events.length) {
    const current = events[i]!;

    // Count consecutive same-kind events with same target
    let count = 1;
    while (
      i + count < events.length &&
      events[i + count]!.kind === current.kind &&
      sameTarget(current, events[i + count]!)
    ) {
      count++;
    }

    if (count >= 3 && current.kind === 'tool_call') {
      // Collapse: "Read: file.ts (x5)"
      result.push({
        ...current,
        target: `${(current as { target: string }).target} (x${count})`,
      } as SessionEvent);
      i += count;
    } else {
      result.push(current);
      i++;
    }
  }

  return result;
}

function sameTarget(a: SessionEvent, b: SessionEvent): boolean {
  if (a.kind === 'tool_call' && b.kind === 'tool_call') {
    return a.tool === b.tool && a.target === b.target;
  }
  return false;
}

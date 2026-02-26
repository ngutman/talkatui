import { useState, useEffect, useRef } from 'react';
import { SessionTailer } from '../core/session-tailer.js';
import { classifyLine, activityFromEvent } from '../core/event-classifier.js';
import { EventBatcher } from '../core/event-batcher.js';
import { CommentaryEngine } from '../core/commentary-engine.js';
import { TIMING } from '../config/defaults.js';
import type { CommentaryLine } from '../types/commentary.js';
import type { TrackedSession, SessionSource } from '../types/session.js';

interface UseCommentaryProps {
  sessions: TrackedSession[];
  jsonlPaths: Map<string, string>;
  provider: string;
  model: string;
  paused: boolean;
  authFile?: string;
  onSessionActivity: (sessionId: string, activity: string) => void;
  onEvent?: (
    sessionId: string,
    event: import('../types/events.js').SessionEvent,
    meta: { isSeed: boolean }
  ) => void;
  batchIntervalMs?: number;
}

interface UseCommentaryResult {
  lines: CommentaryLine[];
  isGenerating: boolean;
}

export function useCommentary({
  sessions,
  jsonlPaths,
  provider,
  model,
  paused,
  authFile,
  onSessionActivity,
  onEvent,
  batchIntervalMs,
}: UseCommentaryProps): UseCommentaryResult {
  const [lines, setLines] = useState<CommentaryLine[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const tailerRef = useRef<SessionTailer | null>(null);
  const batcherRef = useRef<EventBatcher | null>(null);
  const engineRef = useRef<CommentaryEngine | null>(null);
  const sessionSourceMapRef = useRef<Map<string, SessionSource>>(new Map());
  // Use a ref for sessions so the batcher callback always sees the latest value
  const sessionsRef = useRef<TrackedSession[]>(sessions);
  sessionsRef.current = sessions;

  // Initialize engine
  useEffect(() => {
    engineRef.current = new CommentaryEngine({ provider, model, authFile });
    return () => { engineRef.current = null; };
  }, [provider, model, authFile]);

  // Initialize tailer and batcher
  useEffect(() => {
    const tailer = new SessionTailer();
    const batcher = new EventBatcher(batchIntervalMs);

    tailerRef.current = tailer;
    batcherRef.current = batcher;

    // When tailer emits a line, classify and push to batcher
    tailer.on('line', ({ sessionId, line, isSeed }: { sessionId: string; line: string; isSeed: boolean }) => {
      const source = sessionSourceMapRef.current.get(sessionId) ?? 'claude';
      const event = classifyLine(line, source);
      if (!event) return;

      onEvent?.(sessionId, event, { isSeed });

      if (!isSeed) {
        // Update current activity only for live events.
        // Seed lines can be stale and should not flip status/activity.
        const activity = activityFromEvent(event);
        if (activity) {
          onSessionActivity(sessionId, activity);
        }
      }

      if (!pausedRef.current && !isSeed) {
        batcher.push(sessionId, event);
      }
    });

    // When batcher flushes, generate commentary
    batcher.onFlush(async (batch) => {
      const engine = engineRef.current;
      if (!engine) return;

      // Use ref to get latest sessions (not stale closure)
      const currentSessions = sessionsRef.current;
      const session = currentSessions.find((s) => s.id === batch.sessionId);
      const projectName = session?.projectName ?? 'unknown';

      setIsGenerating(true);
      batcher.setInFlight(true);

      try {
        const result = await engine.generateCommentary(projectName, batch.events);

        const newLine: CommentaryLine = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          sessionId: batch.sessionId,
          projectName,
          text: result.text,
          timestamp: new Date(),
          tone: result.tone,
        };

        setLines((prev) => {
          const updated = [...prev, newLine];
          return updated.slice(-TIMING.maxCommentaryLines);
        });
      } catch {
        // Silently skip failed commentary
      } finally {
        setIsGenerating(false);
        batcher.setInFlight(false);
      }
    });

    return () => {
      tailer.stopAll();
      batcher.destroy();
      tailerRef.current = null;
      batcherRef.current = null;
    };
  }, [batchIntervalMs, onSessionActivity, onEvent]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync tailer with active sessions
  useEffect(() => {
    const tailer = tailerRef.current;
    if (!tailer) return;

    // Build source map
    const sourceMap = new Map<string, SessionSource>();
    for (const s of sessions) {
      sourceMap.set(s.id, s.source);
    }
    sessionSourceMapRef.current = sourceMap;

    // Start tailing new sessions
    const activeIds = new Set<string>();
    for (const s of sessions) {
      if (s.status === 'active' || s.status === 'idle') {
        activeIds.add(s.id);
        const jsonlPath = jsonlPaths.get(s.id);
        if (jsonlPath && !tailer.tailedSessionIds.includes(s.id)) {
          tailer.startTailing(s.id, jsonlPath);
        }
      }
    }

    // Stop tailing sessions that are no longer active
    for (const id of tailer.tailedSessionIds) {
      if (!activeIds.has(id)) {
        tailer.stopTailing(id);
      }
    }
  }, [sessions, jsonlPaths]);

  return { lines, isGenerating };
}

import { useState, useEffect, useCallback, useRef } from 'react';
import { scanAllSessions } from '../core/session-scanner.js';
import { TIMING } from '../config/defaults.js';
import type { TrackedSession, ScopeFilter } from '../types/session.js';

interface UseSessionsResult {
  sessions: TrackedSession[];
  selectedId: string | null;
  selectSession: (id: string) => void;
  selectNext: () => void;
  selectPrev: () => void;
  jsonlPaths: Map<string, string>;
}

export function useSessions(scopeFilter: ScopeFilter): UseSessionsResult {
  const [sessions, setSessions] = useState<TrackedSession[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const jsonlPathsRef = useRef<Map<string, string>>(new Map());

  const refresh = useCallback(() => {
    const result = scanAllSessions(scopeFilter);
    setSessions(result.sessions);
    jsonlPathsRef.current = result.jsonlPaths;

    // Auto-select first session if nothing selected or selection disappeared
    if (result.sessions.length > 0) {
      setSelectedId((prev) => {
        if (prev && result.sessions.some((s) => s.id === prev)) return prev;
        return result.sessions[0]!.id;
      });
    } else {
      setSelectedId(null);
    }
  }, [scopeFilter]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, TIMING.scanIntervalMs);
    return () => clearInterval(interval);
  }, [refresh]);

  const selectNext = useCallback(() => {
    setSessions((current) => {
      setSelectedId((prev) => {
        const idx = current.findIndex((s) => s.id === prev);
        const nextIdx = Math.min(idx + 1, current.length - 1);
        return current[nextIdx]?.id ?? prev;
      });
      return current;
    });
  }, []);

  const selectPrev = useCallback(() => {
    setSessions((current) => {
      setSelectedId((prev) => {
        const idx = current.findIndex((s) => s.id === prev);
        const prevIdx = Math.max(idx - 1, 0);
        return current[prevIdx]?.id ?? prev;
      });
      return current;
    });
  }, []);

  return {
    sessions,
    selectedId,
    selectSession: setSelectedId,
    selectNext,
    selectPrev,
    jsonlPaths: jsonlPathsRef.current,
  };
}

import { useCallback, useState } from 'react';
import type { SessionEvent } from '../types/events.js';

export interface SessionInsights {
  toolCalls: number;
  toolErrors: number;
  toolRejected: number;
  bashOk: number;
  bashFail: number;
  filesTouched: number;
  lastAction: string;
  recentActions: string[];
  toolCounts: Record<string, number>;
}

interface UseSessionInsightsResult {
  insightsBySession: Map<string, SessionInsights>;
  handleSessionEvent: (sessionId: string, event: SessionEvent) => void;
}

const MAX_RECENT_ACTIONS = 4;

function initialInsights(): SessionInsights {
  return {
    toolCalls: 0,
    toolErrors: 0,
    toolRejected: 0,
    bashOk: 0,
    bashFail: 0,
    filesTouched: 0,
    lastAction: '',
    recentActions: [],
    toolCounts: {},
  };
}

function withRecent(insights: SessionInsights, action: string): SessionInsights {
  const trimmed = action.trim();
  if (!trimmed) return insights;
  const recent = [...insights.recentActions, trimmed].slice(-MAX_RECENT_ACTIONS);
  return { ...insights, lastAction: trimmed, recentActions: recent };
}

function applyEvent(insights: SessionInsights, event: SessionEvent): SessionInsights {
  let next = insights;

  switch (event.kind) {
    case 'tool_call': {
      const toolCounts = { ...next.toolCounts };
      toolCounts[event.tool] = (toolCounts[event.tool] ?? 0) + 1;
      next = { ...next, toolCalls: next.toolCalls + 1, toolCounts };
      next = withRecent(next, `${event.tool}: ${event.target}`);
      break;
    }
    case 'tool_result_error':
      next = { ...next, toolErrors: next.toolErrors + 1 };
      next = withRecent(next, `${event.tool || 'Tool'} failed`);
      break;
    case 'tool_rejected':
      next = { ...next, toolRejected: next.toolRejected + 1 };
      next = withRecent(next, `${event.tool} rejected`);
      break;
    case 'bash_complete':
      next = event.exitCode === 0
        ? { ...next, bashOk: next.bashOk + 1 }
        : { ...next, bashFail: next.bashFail + 1 };
      next = withRecent(
        next,
        event.exitCode === 0 ? `bash ok: ${event.command}` : `bash fail: ${event.command}`
      );
      break;
    case 'file_edited':
    case 'file_written':
      next = { ...next, filesTouched: next.filesTouched + 1 };
      next = withRecent(next, event.path);
      break;
    default:
      break;
  }

  return next;
}

export function useSessionInsights(): UseSessionInsightsResult {
  const [insightsBySession, setInsightsBySession] = useState<Map<string, SessionInsights>>(new Map());

  const handleSessionEvent = useCallback((sessionId: string, event: SessionEvent) => {
    setInsightsBySession((prev) => {
      const next = new Map(prev);
      const current = next.get(sessionId) ?? initialInsights();
      next.set(sessionId, applyEvent(current, event));
      return next;
    });
  }, []);

  return { insightsBySession, handleSessionEvent };
}


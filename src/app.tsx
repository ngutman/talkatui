import React, { useState, useEffect, useRef } from 'react';
import { Box, useApp, useInput, useStdout } from 'ink';
import { Header, CompactHeader } from './components/layout/Header.js';
import { Footer } from './components/layout/Footer.js';
import { SessionList } from './components/sessions/SessionList.js';
import { SessionInsightsPanel } from './components/sessions/SessionInsights.js';
import { CommentaryFeed } from './components/commentary/CommentaryFeed.js';
import { Ticker } from './components/shared/Ticker.js';
import { Scoreboard } from './components/shared/Scoreboard.js';
import { useSessions } from './hooks/use-sessions.js';
import { useCommentary } from './hooks/use-commentary.js';
import { useSessionInsights } from './hooks/use-session-insights.js';
import { useScores } from './hooks/use-scores.js';
import { VoiceEngine } from './core/voice-engine.js';
import type { SessionEvent } from './types/events.js';
import type { ScopeFilter } from './types/session.js';

export interface AppProps {
  provider: string;
  model: string;
  voice: boolean;
  voiceId?: string;
  scopeFilter: ScopeFilter;
  batchIntervalMs: number;
}

export function App({ provider, model, voice, voiceId, scopeFilter, batchIntervalMs }: AppProps) {
  const { exit } = useApp();
  const { stdout } = useStdout();
  // Keep one row/column as a safety margin to avoid terminal auto-wrap
  // drift, which can cause frame growth artifacts during frequent rerenders.
  const columns = Math.max((stdout?.columns ?? 80) - 1, 40);
  const rows = Math.max((stdout?.rows ?? 24) - 1, 12);
  const useCompact = columns < 80;

  const { sessions, selectedId, selectNext, selectPrev, setSessionActivity, jsonlPaths } = useSessions(scopeFilter);
  const [paused, setPaused] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [voiceAvailable, setVoiceAvailable] = useState(false);
  const [currentProvider] = useState(provider);
  const [currentModel] = useState(model);

  const { scores, handleEvent, handleTone } = useScores();
  const { insightsBySession, handleSessionEvent } = useSessionInsights();
  const selectedSession = sessions.find((s) => s.id === selectedId) ?? null;

  const handleObservedEvent = React.useCallback((sessionId: string, event: SessionEvent, meta: { isSeed: boolean }) => {
    if (meta.isSeed) return;
    handleEvent(event);
    handleSessionEvent(sessionId, event);
  }, [handleEvent, handleSessionEvent]);

  const voiceRef = useRef<VoiceEngine | null>(null);

  // Initialize voice engine
  useEffect(() => {
    const engine = new VoiceEngine({ voiceId });
    const available = engine.init();
    voiceRef.current = engine;
    setVoiceAvailable(available);

    if (voice && available) {
      engine.enable();
      setVoiceEnabled(true);
    }

    return () => {
      engine.destroy();
      voiceRef.current = null;
    };
  }, [voice, voiceId]);

  const { lines: commentaryLines, isGenerating } = useCommentary({
    sessions,
    jsonlPaths,
    provider: currentProvider,
    model: currentModel,
    paused,
    onSessionActivity: setSessionActivity,
    onEvent: handleObservedEvent,
    batchIntervalMs,
  });

  // Apply tone and voice for newly added commentary lines.
  // Track by line id (not index) so capped arrays don't break processing.
  const processedLineIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const processed = processedLineIdsRef.current;
    const currentIds = new Set(commentaryLines.map((line) => line.id));

    // Prune ids that fell out of the capped commentary buffer.
    for (const id of processed) {
      if (!currentIds.has(id)) {
        processed.delete(id);
      }
    }

    for (const line of commentaryLines) {
      if (processed.has(line.id)) continue;
      handleTone(line.tone);
      if (voiceEnabled && voiceRef.current) {
        voiceRef.current.speak(line.text);
      }
      processed.add(line.id);
    }
  }, [commentaryLines, voiceEnabled, handleTone]);

  useInput((input, key) => {
    if (input === 'q') {
      voiceRef.current?.destroy();
      exit();
    }
    if (input === 'p') {
      setPaused((prev) => !prev);
    }
    if (input === 'v') {
      const engine = voiceRef.current;
      if (engine?.isAvailable) {
        const nowEnabled = engine.toggle();
        setVoiceEnabled(nowEnabled);
      }
    }
    if (key.tab || key.downArrow) {
      selectNext();
    }
    if (key.upArrow) {
      selectPrev();
    }
  });

  // Calculate layout sizes based on terminal dimensions.
  // The root container is clamped to terminal height so Ink never
  // scrolls past the viewport (which causes the "growing" artifact).
  const showScoreboard = rows >= 20;
  const headerRows = useCompact ? 3 : 7;
  const scoreboardRows = showScoreboard ? 4 : 0;
  const tickerRows = 3;
  const footerRows = 1;
  const chromeRows = headerRows + scoreboardRows + tickerRows + footerRows;
  const contentRows = Math.max(rows - chromeRows, 6);
  const maxCommentaryVisible = Math.max(Math.floor(contentRows / 3), 3);
  const showInsights = contentRows >= 14;
  const sessionsRows = showInsights ? Math.max(Math.floor(contentRows * 0.55), 6) : contentRows;
  const insightsRows = showInsights ? Math.max(contentRows - sessionsRows, 6) : 0;

  return (
    <Box flexDirection="column" width={columns} height={rows}>
      {useCompact ? <CompactHeader /> : <Header />}

      <Box flexDirection="row" height={contentRows}>
        <Box width="35%" flexDirection="column">
          <Box height={sessionsRows}>
            <SessionList
              sessions={sessions}
              selectedId={selectedId}
            />
          </Box>
          {showInsights ? (
            <Box height={insightsRows}>
              <SessionInsightsPanel
                session={selectedSession}
                insights={selectedSession ? (insightsBySession.get(selectedSession.id) ?? null) : null}
              />
            </Box>
          ) : null}
        </Box>
        <Box width="65%" flexDirection="column">
          <CommentaryFeed
            lines={commentaryLines}
            isGenerating={isGenerating}
            paused={paused}
            maxVisible={maxCommentaryVisible}
          />
        </Box>
      </Box>

      {showScoreboard && <Scoreboard scores={scores} width={columns} />}

      <Ticker sessions={sessions} />

      <Footer
        provider={currentProvider}
        model={currentModel}
        voiceEnabled={voiceEnabled}
        voiceAvailable={voiceAvailable}
        paused={paused}
      />
    </Box>
  );
}

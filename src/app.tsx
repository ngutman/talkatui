import React, { useState, useEffect, useRef } from 'react';
import { Box, useApp, useInput, useStdout } from 'ink';
import { Header, CompactHeader } from './components/layout/Header.js';
import { Footer } from './components/layout/Footer.js';
import { ModelPicker } from './components/layout/ModelPicker.js';
import { StartupHealthBar } from './components/layout/StartupHealthBar.js';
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
import { getStartupHealthReport } from './core/startup-health.js';
import { flattenModelCatalog, findModelOptionIndex } from './config/model-catalog.js';
import type { SessionEvent } from './types/events.js';
import type { ScopeFilter } from './types/session.js';
import type { VoiceTier } from './core/voice-engine.js';

export interface AppProps {
  provider: string;
  model: string;
  voice: boolean;
  voiceId?: string;
  voiceTier?: VoiceTier;
  scopeFilter: ScopeFilter;
  batchIntervalMs: number;
  authFile?: string;
}

export function App({ provider, model, voice, voiceId, voiceTier, scopeFilter, batchIntervalMs, authFile }: AppProps) {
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
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [currentProvider, setCurrentProvider] = useState(provider);
  const [currentModel, setCurrentModel] = useState(model);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const modelOptionsRef = useRef(flattenModelCatalog());
  const [modelPickerIndex, setModelPickerIndex] = useState(() =>
    findModelOptionIndex(modelOptionsRef.current, provider, model)
  );

  const { scores, handleEvent, handleTone } = useScores();
  const { insightsBySession, handleSessionEvent } = useSessionInsights();
  const selectedSession = sessions.find((s) => s.id === selectedId) ?? null;
  const startupHealth = getStartupHealthReport({
    provider: currentProvider,
    voiceRequested: voice,
    scopeFilter,
    authFile,
  });

  const handleObservedEvent = React.useCallback((sessionId: string, event: SessionEvent, meta: { isSeed: boolean }) => {
    if (meta.isSeed) return;
    handleEvent(event);
    handleSessionEvent(sessionId, event);
  }, [handleEvent, handleSessionEvent]);

  const voiceRef = useRef<VoiceEngine | null>(null);

  // Initialize voice engine
  useEffect(() => {
    const engine = new VoiceEngine({ voiceId, voiceTier });
    const available = engine.init();
    voiceRef.current = engine;
    setVoiceAvailable(available);
    setVoiceError(null);

    if (voice && available) {
      engine.enable();
      setVoiceEnabled(true);
    }

    return () => {
      engine.destroy();
      voiceRef.current = null;
      setVoiceError(null);
    };
  }, [voice, voiceId, voiceTier]);

  // Mirror async voice engine errors into UI state.
  useEffect(() => {
    const interval = setInterval(() => {
      const nextError = voiceRef.current?.lastError ?? null;
      setVoiceError((prev) => (prev === nextError ? prev : nextError));
    }, 400);

    return () => clearInterval(interval);
  }, []);

  const { lines: commentaryLines, isGenerating } = useCommentary({
    sessions,
    jsonlPaths,
    provider: currentProvider,
    model: currentModel,
    paused,
    authFile,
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
    if (modelPickerOpen) {
      const optionCount = modelOptionsRef.current.length;
      if (key.escape) {
        setModelPickerOpen(false);
        return;
      }
      if (input === 'm') {
        setModelPickerOpen(false);
        return;
      }
      if (optionCount === 0) {
        return;
      }
      if (key.tab) {
        setModelPickerIndex((prev) => (prev + 1) % optionCount);
        return;
      }
      if (key.upArrow || input === 'k') {
        setModelPickerIndex((prev) => (prev - 1 + optionCount) % optionCount);
        return;
      }
      if (key.downArrow || input === 'j') {
        setModelPickerIndex((prev) => (prev + 1) % optionCount);
        return;
      }
      if (key.return) {
        const picked = modelOptionsRef.current[modelPickerIndex];
        if (picked) {
          setCurrentProvider(picked.provider);
          setCurrentModel(picked.model);
        }
        setModelPickerOpen(false);
        return;
      }
    }

    if (input === 'q') {
      voiceRef.current?.destroy();
      exit();
    }
    if (input === 'm') {
      setModelPickerOpen(true);
      if (modelOptionsRef.current.length > 0) {
        setModelPickerIndex(findModelOptionIndex(modelOptionsRef.current, currentProvider, currentModel));
      }
    }
    if (input === 'p') {
      setPaused((prev) => !prev);
    }
    if (input === 'v') {
      const engine = voiceRef.current;
      if (engine?.isAvailable) {
        const nowEnabled = engine.toggle();
        setVoiceEnabled(nowEnabled);
        if (!nowEnabled) {
          setVoiceError(engine.lastError);
        }
      }
    }
    if (key.tab || key.downArrow || input === 'j') {
      selectNext();
    }
    if (key.upArrow || input === 'k') {
      selectPrev();
    }
  });

  // Calculate layout sizes based on terminal dimensions.
  // The root container is clamped to terminal height so Ink never
  // scrolls past the viewport (which causes the "growing" artifact).
  const showScoreboard = rows >= 20;
  const showHealth = startupHealth.issues.length > 0;
  const pickerRows = modelPickerOpen ? 10 : 0;
  const headerRows = useCompact ? 3 : 7;
  const healthRows = showHealth ? 3 : 0;
  const scoreboardRows = showScoreboard ? 4 : 0;
  const tickerRows = 3;
  const footerRows = voiceError ? 2 : 1;
  const chromeRows = headerRows + healthRows + pickerRows + scoreboardRows + tickerRows + footerRows;
  const contentRows = Math.max(rows - chromeRows, 6);
  const maxCommentaryVisible = Math.max(Math.floor(contentRows / 3), 3);
  const showInsights = contentRows >= 14;
  const minInsightsRows = 8;
  const desiredSessionsRows = Math.max(6, Math.min(Math.floor(contentRows * 0.5), sessions.length * 4 + 4));
  const sessionsRows = showInsights ? Math.min(desiredSessionsRows, contentRows - minInsightsRows) : contentRows;
  const insightsRows = showInsights ? Math.max(contentRows - sessionsRows, minInsightsRows) : 0;

  return (
    <Box flexDirection="column" width={columns} height={rows}>
      {useCompact ? <CompactHeader /> : <Header />}
      {showHealth ? <StartupHealthBar report={startupHealth} /> : null}
      {modelPickerOpen ? (
        <Box height={pickerRows}>
          <ModelPicker
            options={modelOptionsRef.current}
            selectedIndex={modelPickerIndex}
            currentProvider={currentProvider}
            currentModel={currentModel}
          />
        </Box>
      ) : null}

      <Box flexDirection="row" height={contentRows}>
        <Box width="35%" flexDirection="column" minWidth={0}>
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
        <Box width="65%" flexDirection="column" minWidth={0}>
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
        voiceError={voiceError}
        paused={paused}
      />
    </Box>
  );
}

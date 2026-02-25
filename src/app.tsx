import React, { useState, useEffect, useRef } from 'react';
import { Box, Text, useApp, useInput, useStdout } from 'ink';
import { Header, CompactHeader } from './components/layout/Header.js';
import { Footer } from './components/layout/Footer.js';
import { SessionList } from './components/sessions/SessionList.js';
import { CommentaryFeed } from './components/commentary/CommentaryFeed.js';
import { Ticker } from './components/shared/Ticker.js';
import { useSessions } from './hooks/use-sessions.js';
import { useCommentary } from './hooks/use-commentary.js';
import { VoiceEngine } from './core/voice-engine.js';
import { COLORS } from './config/defaults.js';
import type { ScopeFilter } from './types/session.js';

export interface AppProps {
  provider: string;
  model: string;
  voice: boolean;
  voiceId?: string;
  scopeFilter: ScopeFilter;
}

export function App({ provider, model, voice, voiceId, scopeFilter }: AppProps) {
  const { exit } = useApp();
  const { stdout } = useStdout();
  const columns = stdout?.columns ?? 80;
  const rows = stdout?.rows ?? 24;
  const useCompact = columns < 80;

  const { sessions, selectedId, selectNext, selectPrev, jsonlPaths } = useSessions(scopeFilter);
  const [paused, setPaused] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [currentProvider] = useState(provider);
  const [currentModel] = useState(model);

  const voiceRef = useRef<VoiceEngine | null>(null);

  // Initialize voice engine
  useEffect(() => {
    const engine = new VoiceEngine({ voiceId });
    const available = engine.init();
    voiceRef.current = engine;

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
  });

  // Speak new commentary lines
  const lastSpokenRef = useRef(0);
  useEffect(() => {
    if (!voiceEnabled || !voiceRef.current) return;

    const newLines = commentaryLines.slice(lastSpokenRef.current);
    for (const line of newLines) {
      voiceRef.current.speak(line.text);
    }
    lastSpokenRef.current = commentaryLines.length;
  }, [commentaryLines, voiceEnabled]);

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
    if (key.upArrow) {
      selectPrev();
    }
    if (key.downArrow) {
      selectNext();
    }
  });

  // Calculate how many commentary lines to show based on terminal height
  // Header ~7, ticker ~3, footer ~1, padding ~2 = ~13 lines of chrome
  const availableRows = Math.max(rows - 13, 6);
  const maxCommentaryVisible = Math.max(Math.floor(availableRows / 3), 3);

  return (
    <Box flexDirection="column">
      {useCompact ? <CompactHeader /> : <Header />}

      <Box flexDirection="row">
        <Box width="35%" flexDirection="column">
          <SessionList
            sessions={sessions}
            selectedId={selectedId}
          />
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

      <Ticker sessions={sessions} />

      <Footer
        provider={currentProvider}
        model={currentModel}
        voiceEnabled={voiceEnabled}
        paused={paused}
      />

      {sessions.length === 0 && commentaryLines.length === 0 && (
        <Box justifyContent="center">
          <Text color={COLORS.textDim}>
            Start a Claude Code or Codex session and the commentator will go live!
          </Text>
        </Box>
      )}
    </Box>
  );
}

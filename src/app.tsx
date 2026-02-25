import React, { useState } from 'react';
import { Box, useApp, useInput, useStdout } from 'ink';
import { Header, CompactHeader } from './components/layout/Header.js';
import { Footer } from './components/layout/Footer.js';
import { SessionList } from './components/sessions/SessionList.js';
import { CommentaryFeed } from './components/commentary/CommentaryFeed.js';
import { COLORS } from './config/defaults.js';
import type { TrackedSession } from './types/session.js';
import type { CommentaryLine } from './types/commentary.js';
import type { ScopeFilter } from './types/session.js';

export interface AppProps {
  provider: string;
  model: string;
  voice: boolean;
  scopeFilter: ScopeFilter;
}

export function App({ provider, model, voice }: AppProps) {
  const { exit } = useApp();
  const { stdout } = useStdout();
  const columns = stdout?.columns ?? 80;
  const useCompact = columns < 80;

  const [sessions] = useState<TrackedSession[]>([]);
  const [selectedId] = useState<string | null>(null);
  const [commentaryLines] = useState<CommentaryLine[]>([]);
  const [paused, setPaused] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(voice);
  const [currentProvider] = useState(provider);
  const [currentModel] = useState(model);

  useInput((input, key) => {
    if (input === 'q') {
      exit();
    }
    if (input === 'p') {
      setPaused((prev) => !prev);
    }
    if (input === 'v') {
      setVoiceEnabled((prev) => !prev);
    }
    // tab, m, arrows will be wired up in later phases
    void key;
  });

  return (
    <Box flexDirection="column" width={columns}>
      {useCompact ? <CompactHeader /> : <Header />}

      <Box flexDirection="row" height={20}>
        <Box width="40%">
          <SessionList
            sessions={sessions}
            selectedId={selectedId}
          />
        </Box>
        <Box width="60%">
          <CommentaryFeed
            lines={commentaryLines}
            isGenerating={false}
            paused={paused}
          />
        </Box>
      </Box>

      <Footer
        provider={currentProvider}
        model={currentModel}
        voiceEnabled={voiceEnabled}
        paused={paused}
      />
    </Box>
  );
}

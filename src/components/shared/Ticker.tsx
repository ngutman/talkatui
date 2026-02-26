import React, { useState, useEffect } from 'react';
import { Box, Text } from 'ink';
import { COLORS } from '../../config/defaults.js';
import type { TrackedSession } from '../../types/session.js';

interface TickerProps {
  sessions: TrackedSession[];
}

export function Ticker({ sessions }: TickerProps) {
  const [offset, setOffset] = useState(0);

  const activeSessions = sessions.filter((s) => s.status === 'active' && s.currentActivity);

  const tickerItems = activeSessions.map((s) => {
    const badge =
      s.source === 'claude' ? '[CC]' :
      s.source === 'codex' ? '[CX]' :
      '[PI]';
    return `${badge} ${s.projectName}: ${s.currentActivity}`;
  });

  const tickerText = tickerItems.length > 0
    ? tickerItems.join(' | ')
    : 'Waiting for agent activity...';

  // Scroll the ticker
  useEffect(() => {
    if (tickerText.length <= 70) return;

    const interval = setInterval(() => {
      setOffset((prev) => (prev + 1) % (tickerText.length + 10));
    }, 200);

    return () => clearInterval(interval);
  }, [tickerText]);

  const displayText = tickerText.length <= 70
    ? tickerText
    : (tickerText + '          ' + tickerText).slice(offset, offset + 70);

  return (
    <Box
      borderStyle="single"
      borderColor={COLORS.border}
      paddingX={1}
    >
      <Text color={COLORS.ticker} bold>
        {'>'} {displayText}
      </Text>
    </Box>
  );
}

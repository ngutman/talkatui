import React from 'react';
import { Box, Text } from 'ink';
import { COLORS } from '../../config/defaults.js';

interface FooterProps {
  provider: string;
  model: string;
  voiceEnabled: boolean;
  voiceAvailable: boolean;
  paused: boolean;
}

export function Footer({ provider, model, voiceEnabled, voiceAvailable, paused }: FooterProps) {
  const modelShort = model.replace(/^claude-/, '').replace(/^gpt-/, '');
  const voiceLabel = !voiceAvailable
    ? 'Voice: N/A'
    : voiceEnabled
      ? 'Voice: ON'
      : 'Voice: OFF';

  const statusLine = [
    '[q] Quit',
    '[m] Model',
    '[tab/↓/j] Next',
    '[↑/k] Prev',
    `[v] ${voiceLabel}`,
    `[p] ${paused ? 'Resume' : 'Pause'}`,
    `Model: ${provider}/${modelShort}`,
  ].join('  ');

  return (
    <Box>
      <Text color={COLORS.textDim} wrap="truncate-end">
        {statusLine}
      </Text>
    </Box>
  );
}

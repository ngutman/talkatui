import React from 'react';
import { Box, Text } from 'ink';
import { COLORS } from '../../config/defaults.js';

interface FooterProps {
  provider: string;
  model: string;
  voiceEnabled: boolean;
  voiceAvailable: boolean;
  voiceError?: string | null;
  paused: boolean;
}

export function Footer({ provider, model, voiceEnabled, voiceAvailable, voiceError, paused }: FooterProps) {
  const modelShort = model.replace(/^claude-/, '').replace(/^gpt-/, '');
  const voiceLabel = !voiceAvailable
    ? 'Voice: N/A'
    : voiceEnabled
      ? 'Voice: ON'
      : 'Voice: OFF';

  const statusLine = [
    '[q] Quit',
    '[tab/down/j] Next',
    '[up/k] Prev',
    `[v] ${voiceLabel}`,
    `[p] ${paused ? 'Resume' : 'Pause'}`,
    `Model [m]: ${provider}/${modelShort}`,
  ].join('  ');

  const compactVoiceError = voiceError
    ? voiceError.replace(/\s+/g, ' ').trim().slice(0, 100)
    : null;

  return (
    <Box flexDirection="column">
      <Text color={COLORS.textDim} wrap="truncate-end">
        {statusLine}
      </Text>
      {compactVoiceError ? (
        <Text color={COLORS.tonePanic} wrap="truncate-end">
          Voice error: {compactVoiceError}
        </Text>
      ) : null}
    </Box>
  );
}

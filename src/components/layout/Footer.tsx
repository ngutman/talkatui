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

function KeyHint({ keyName, label }: { keyName: string; label: string }) {
  return (
    <Text>
      <Text color={COLORS.header2} bold>[{keyName}]</Text>
      <Text color={COLORS.textDim}> {label}  </Text>
    </Text>
  );
}

export function Footer({ provider, model, voiceEnabled, voiceAvailable, paused }: FooterProps) {
  const modelShort = model.replace(/^claude-/, '').replace(/^gpt-/, '');
  const voiceLabel = !voiceAvailable
    ? 'Voice: N/A'
    : voiceEnabled
      ? 'Voice: ON'
      : 'Voice: OFF';

  return (
    <Box gap={1} flexWrap="wrap">
      <KeyHint keyName="q" label="Quit" />
      <KeyHint keyName="tab" label="Next" />
      <Text color={COLORS.textDim}>Model: {provider}/{modelShort}  </Text>
      <KeyHint keyName="v" label={voiceLabel} />
      <KeyHint keyName="p" label={paused ? 'Resume' : 'Pause'} />
      <KeyHint keyName="↑↓" label="Scroll" />
    </Box>
  );
}

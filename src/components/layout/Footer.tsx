import React from 'react';
import { Box, Text } from 'ink';
import { COLORS } from '../../config/defaults.js';

interface FooterProps {
  provider: string;
  model: string;
  voiceEnabled: boolean;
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

export function Footer({ provider, model, voiceEnabled, paused }: FooterProps) {
  const modelShort = model.replace(/^claude-/, '').replace(/^gpt-/, '');

  return (
    <Box gap={1}>
      <KeyHint keyName="q" label="Quit" />
      <KeyHint keyName="tab" label="Switch" />
      <KeyHint keyName="m" label={`Model: ${provider}/${modelShort}`} />
      <KeyHint keyName="v" label={`Voice: ${voiceEnabled ? 'ON' : 'OFF'}`} />
      <KeyHint keyName="p" label={paused ? 'Resume' : 'Pause'} />
      <KeyHint keyName="↑↓" label="Scroll" />
    </Box>
  );
}

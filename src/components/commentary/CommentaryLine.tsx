import React from 'react';
import { Box, Text } from 'ink';
import { COLORS } from '../../config/defaults.js';
import { formatTime } from '../../utils/time-ago.js';
import type { CommentaryLine as CommentaryLineType } from '../../types/commentary.js';

interface CommentaryLineProps {
  line: CommentaryLineType;
}

const TONE_COLORS: Record<string, string> = {
  hype: COLORS.toneHype,
  shock: COLORS.toneShock,
  sass: COLORS.toneSass,
  chill: COLORS.toneChill,
  panic: COLORS.tonePanic,
};

export function CommentaryLineView({ line }: CommentaryLineProps) {
  const toneColor = TONE_COLORS[line.tone] ?? COLORS.textPrimary;

  return (
    <Box flexDirection="column">
      <Box gap={1}>
        <Text color={COLORS.textDim}>[{formatTime(line.timestamp)}]</Text>
        <Text color={COLORS.header2} bold>{line.projectName}</Text>
      </Box>
      <Box marginLeft={1}>
        <Text color={toneColor} bold={line.tone === 'panic'} wrap="wrap">
          {line.text}
        </Text>
      </Box>
    </Box>
  );
}

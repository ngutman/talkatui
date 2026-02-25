import React from 'react';
import { Box, Text } from 'ink';
import { COLORS } from '../../config/defaults.js';
import { formatTime } from '../../utils/time-ago.js';
import type { CommentaryLine as CommentaryLineType } from '../../types/commentary.js';
import type { SessionSource } from '../../types/session.js';

interface CommentaryLineProps {
  line: CommentaryLineType;
  source?: SessionSource;
}

const TONE_COLORS: Record<string, string> = {
  hype: COLORS.toneHype,
  shock: COLORS.toneShock,
  sass: COLORS.toneSass,
  chill: COLORS.toneChill,
  panic: COLORS.tonePanic,
};

export function CommentaryLineView({ line, source }: CommentaryLineProps) {
  const toneColor = TONE_COLORS[line.tone] ?? COLORS.textPrimary;
  const badgeColor = source === 'codex' ? COLORS.badgeCodex : COLORS.badgeClaude;
  const badgeLabel = source === 'codex' ? 'CX' : 'CC';

  return (
    <Box flexDirection="column" marginBottom={1}>
      <Box gap={1}>
        <Text color={COLORS.textDim}>[{formatTime(line.timestamp)}]</Text>
        <Text color={badgeColor} bold>[{badgeLabel}]</Text>
        <Text color={COLORS.header2} bold>{line.projectName}</Text>
      </Box>
      <Box marginLeft={2}>
        <Text color={toneColor} bold={line.tone === 'panic'}>
          {line.text}
        </Text>
      </Box>
    </Box>
  );
}

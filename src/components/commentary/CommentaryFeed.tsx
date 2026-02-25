import React from 'react';
import { Box, Text } from 'ink';
import { RetroBox } from '../shared/RetroBox.js';
import { LiveIndicator } from './LiveIndicator.js';
import { CommentaryLineView } from './CommentaryLine.js';
import { COLORS } from '../../config/defaults.js';
import type { CommentaryLine } from '../../types/commentary.js';

interface CommentaryFeedProps {
  lines: CommentaryLine[];
  isGenerating: boolean;
  paused: boolean;
  maxVisible?: number;
}

export function CommentaryFeed({ lines, isGenerating, paused, maxVisible = 8 }: CommentaryFeedProps) {
  const visibleLines = lines.slice(-maxVisible);

  return (
    <RetroBox title="LIVE COMMENTARY" titleColor={COLORS.header1}>
      <Box gap={1}>
        <LiveIndicator />
        {paused && (
          <Text color={COLORS.toneHype} bold>PAUSED</Text>
        )}
      </Box>
      {lines.length === 0 ? (
        <Box flexDirection="column" paddingY={1}>
          <Text color={COLORS.textDim}>
            Waiting for action...
          </Text>
          <Text color={COLORS.textDim}>
            The commentator is warming up!
          </Text>
        </Box>
      ) : (
        <Box flexDirection="column">
          {visibleLines.map((line) => (
            <CommentaryLineView key={line.id} line={line} />
          ))}
        </Box>
      )}
      {isGenerating && (
        <Text color={COLORS.header2}>{'\u258B'}</Text>
      )}
    </RetroBox>
  );
}

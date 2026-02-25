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
}

export function CommentaryFeed({ lines, isGenerating, paused }: CommentaryFeedProps) {
  return (
    <RetroBox title="LIVE COMMENTARY" titleColor={COLORS.header1}>
      <Box>
        <LiveIndicator />
        {paused && (
          <Text color={COLORS.toneHype} bold> PAUSED</Text>
        )}
      </Box>
      <Box flexDirection="column" marginTop={1}>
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
          lines.slice(-15).map((line) => (
            <CommentaryLineView key={line.id} line={line} />
          ))
        )}
        {isGenerating && (
          <Text color={COLORS.header2}>{'\u258B'}</Text>
        )}
      </Box>
    </RetroBox>
  );
}

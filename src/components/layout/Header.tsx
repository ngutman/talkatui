import React from 'react';
import { Box, Text } from 'ink';
import { COLORS } from '../../config/defaults.js';

const BANNER = [
  '████████  █████  ██      ██   ██  █████  ████████ ██    ██ ██',
  '   ██    ██   ██ ██      ██  ██  ██   ██    ██    ██    ██ ██',
  '   ██    ███████ ██      █████   ███████    ██    ██    ██ ██',
  '   ██    ██   ██ ██      ██  ██  ██   ██    ██    ██    ██ ██',
  '   ██    ██   ██ ███████ ██   ██ ██   ██    ██     ██████  ██',
];

const BANNER_COLORS = [
  COLORS.header1,
  COLORS.header2,
  COLORS.header1,
  COLORS.header2,
  COLORS.header1,
];

export function Header() {
  return (
    <Box
      flexDirection="column"
      alignItems="center"
      borderStyle="double"
      borderColor={COLORS.border}
      paddingX={1}
    >
      {BANNER.map((line, i) => (
        <Text key={i} color={BANNER_COLORS[i]} bold>
          {line}
        </Text>
      ))}
    </Box>
  );
}

export function CompactHeader() {
  return (
    <Box
      justifyContent="center"
      borderStyle="double"
      borderColor={COLORS.border}
      paddingX={1}
    >
      <Text color={COLORS.header1} bold>
        T
      </Text>
      <Text color={COLORS.header2} bold>
        A
      </Text>
      <Text color={COLORS.header1} bold>
        L
      </Text>
      <Text color={COLORS.header2} bold>
        K
      </Text>
      <Text color={COLORS.header1} bold>
        A
      </Text>
      <Text color={COLORS.header2} bold>
        T
      </Text>
      <Text color={COLORS.header1} bold>
        U
      </Text>
      <Text color={COLORS.header2} bold>
        I
      </Text>
    </Box>
  );
}

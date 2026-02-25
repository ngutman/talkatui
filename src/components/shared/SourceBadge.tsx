import React from 'react';
import { Text } from 'ink';
import { COLORS } from '../../config/defaults.js';
import type { SessionSource } from '../../types/session.js';

interface SourceBadgeProps {
  source: SessionSource;
}

export function SourceBadge({ source }: SourceBadgeProps) {
  const label = source === 'claude' ? 'CC' : 'CX';
  const color = source === 'claude' ? COLORS.badgeClaude : COLORS.badgeCodex;

  return (
    <Text color={color} bold>
      [{label}]
    </Text>
  );
}

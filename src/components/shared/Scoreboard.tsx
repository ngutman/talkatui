import React from 'react';
import { Box, Text } from 'ink';
import { COLORS } from '../../config/defaults.js';
import { formatCombo } from '../../core/score-calculator.js';
import type { ScoreState } from '../../types/scores.js';

interface ScoreboardProps {
  scores: ScoreState;
  width: number;
}

function hypeColor(value: number): string {
  return value >= 90 ? COLORS.hypeBarHot : COLORS.hypeBar;
}

function chaosColor(value: number): string {
  if (value >= 60) return COLORS.chaosHigh;
  if (value >= 30) return COLORS.chaosMid;
  return COLORS.chaosLow;
}

interface MeterBarProps {
  label: string;
  value: number;
  barWidth: number;
  fillColor: string;
}

function MeterBar({ label, value, barWidth, fillColor }: MeterBarProps) {
  const filled = Math.round((value / 100) * barWidth);
  const empty = barWidth - filled;
  const displayValue = Math.round(value).toString().padStart(3, ' ');

  return (
    <Text>
      <Text color={COLORS.scoreLabel} bold>{label} </Text>
      <Text color={fillColor}>{'█'.repeat(filled)}</Text>
      <Text color={COLORS.meterEmpty}>{'░'.repeat(empty)}</Text>
      <Text color={COLORS.scoreLabel}> {displayValue}</Text>
    </Text>
  );
}

export function Scoreboard({ scores, width }: ScoreboardProps) {
  // Calculate bar widths: allocate space for labels, values, combo, and spacing
  // Layout: "HYPE <bar> <val>  CHAOS <bar> <val>"
  // Inner width = width - 2 (border) - 2 (paddingX)
  const inner = width - 4;
  const combo = formatCombo(scores.streak);
  // "HYPE " = 5, " nnn" = 4, "  CHAOS " = 8, " nnn" = 4
  const fixedChars = 5 + 4 + 2 + 6 + 4;
  const totalBarChars = Math.max(inner - fixedChars, 10);
  const hypeBarW = Math.floor(totalBarChars * 0.55);
  const chaosBarW = totalBarChars - hypeBarW;

  const streakLabel = combo || `x${scores.streak} STREAK`;
  const statsLine = `${streakLabel}  Peak: x${scores.peakStreak}  Edits: ${scores.edits}  Commands: ${scores.commands}  Errors: ${scores.errors}`;

  return (
    <Box
      flexDirection="column"
      borderStyle="single"
      borderColor={COLORS.border}
      paddingX={1}
    >
      <Box>
        <MeterBar label="HYPE" value={scores.hype} barWidth={hypeBarW} fillColor={hypeColor(scores.hype)} />
        <Text>  </Text>
        <MeterBar label="CHAOS" value={scores.chaos} barWidth={chaosBarW} fillColor={chaosColor(scores.chaos)} />
      </Box>
      <Text color={COLORS.textDim} wrap="truncate-end">
        {statsLine}
      </Text>
    </Box>
  );
}

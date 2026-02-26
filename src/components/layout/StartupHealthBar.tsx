import React from 'react';
import { Box, Text } from 'ink';
import { COLORS } from '../../config/defaults.js';
import type { StartupHealthReport } from '../../core/startup-health.js';

interface StartupHealthBarProps {
  report: StartupHealthReport;
}

export function StartupHealthBar({ report }: StartupHealthBarProps) {
  if (report.issues.length === 0) return null;

  const first = report.issues[0]!;
  const more = report.issues.length - 1;
  const prefix = report.hasErrors ? 'STARTUP ERROR' : 'STARTUP WARN';
  const color = report.hasErrors ? COLORS.tonePanic : COLORS.healthCaution;
  const summary = `${prefix}: ${first.message}${more > 0 ? ` (+${more} more)` : ''}  ${first.fix}`;

  return (
    <Box borderStyle="single" borderColor={COLORS.border} paddingX={1}>
      <Text color={color} wrap="truncate-end">
        {summary}
      </Text>
    </Box>
  );
}


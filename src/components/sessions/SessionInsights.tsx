import React from 'react';
import { Box, Text } from 'ink';
import { RetroBox } from '../shared/RetroBox.js';
import { COLORS } from '../../config/defaults.js';
import type { TrackedSession } from '../../types/session.js';
import type { SessionInsights } from '../../hooks/use-session-insights.js';

interface SessionInsightsProps {
  session: TrackedSession | null;
  insights: SessionInsights | null;
}

function topTools(toolCounts: Record<string, number>): string {
  const pairs = Object.entries(toolCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  if (pairs.length === 0) return 'None yet';
  return pairs.map(([name, count]) => `${name} x${count}`).join(', ');
}

export function SessionInsightsPanel({ session, insights }: SessionInsightsProps) {
  if (!session) {
    return (
      <RetroBox title="SESSION INSIGHTS" titleColor={COLORS.header1}>
        <Text color={COLORS.textDim}>Select a session to inspect activity.</Text>
      </RetroBox>
    );
  }

  if (!insights) {
    return (
      <RetroBox title="SESSION INSIGHTS" titleColor={COLORS.header1}>
        <Text color={COLORS.header2} bold wrap="truncate-end">{session.projectName}</Text>
        <Text color={COLORS.textDim}>No events yet.</Text>
      </RetroBox>
    );
  }

  return (
    <RetroBox title="SESSION INSIGHTS" titleColor={COLORS.header1}>
      <Text color={COLORS.header2} bold wrap="truncate-end">
        {session.projectName}
      </Text>
      <Text color={COLORS.textDim}>Live window</Text>
      <Box marginTop={1} flexDirection="column">
        <Text color={COLORS.textDim} wrap="truncate-end">
          Tool calls: {insights.toolCalls}  Errors: {insights.toolErrors}  Rejected: {insights.toolRejected}
        </Text>
        <Text color={COLORS.textDim} wrap="truncate-end">
          Bash ok/fail: {insights.bashOk}/{insights.bashFail}  Files: {insights.filesTouched}
        </Text>
        <Text color={COLORS.textDim} wrap="truncate-end">
          Top tools: {topTools(insights.toolCounts)}
        </Text>
        <Text color={COLORS.textDim} wrap="truncate-end">
          Last: {insights.lastAction || 'n/a'}
        </Text>
      </Box>

      {insights.recentActions.length > 0 ? (
        <Box marginTop={1} flexDirection="column">
          {insights.recentActions.map((action, i) => (
            <Text key={`${i}-${action}`} color={COLORS.textDim} wrap="truncate-end">
              - {action}
            </Text>
          ))}
        </Box>
      ) : null}
    </RetroBox>
  );
}

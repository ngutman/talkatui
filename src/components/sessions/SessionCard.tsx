import React from 'react';
import { Box, Text } from 'ink';
import { COLORS } from '../../config/defaults.js';
import { SourceBadge } from '../shared/SourceBadge.js';
import { PixelBar } from '../shared/PixelBar.js';
import { timeAgo } from '../../utils/time-ago.js';
import type { TrackedSession } from '../../types/session.js';

interface SessionCardProps {
  session: TrackedSession;
  selected: boolean;
}

export function SessionCard({ session, selected }: SessionCardProps) {
  const statusIcon =
    session.status === 'active' ? '\u26A1' :   // ⚡
    session.status === 'idle' ? '\uD83D\uDCA4' :     // 💤
    '\uD83D\uDC80';                                    // 💀

  const nameColor =
    session.status === 'active' ? COLORS.sessionActive :
    session.status === 'idle' ? COLORS.sessionIdle :
    COLORS.sessionEnded;

  return (
    <Box flexDirection="column" marginBottom={1}>
      <Box gap={1}>
        <Text color={COLORS.header2}>{selected ? '\u25B8' : ' '}</Text>
        <SourceBadge source={session.source} />
        <Text color={nameColor} bold>
          {session.projectName}
        </Text>
        <Text color={COLORS.textDim}>({session.gitBranch})</Text>
      </Box>
      <Box marginLeft={3} flexDirection="column">
        <Text color={COLORS.textDim}>{session.model}</Text>
        {session.source === 'claude' && (
          <PixelBar
            percent={session.usedPercent}
            status={session.contextStatus}
          />
        )}
        <Text>
          <Text>{statusIcon} </Text>
          <Text color={COLORS.textDim}>
            {session.status === 'active'
              ? session.currentActivity
              : `${session.status === 'idle' ? 'Idle' : 'Ended'} ${timeAgo(session.lastEventTime)}`}
          </Text>
        </Text>
      </Box>
    </Box>
  );
}

import React, { useState, useEffect } from 'react';
import { Text } from 'ink';
import { COLORS } from '../../config/defaults.js';

export function LiveIndicator() {
  const [bright, setBright] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setBright((prev) => !prev);
    }, 800);
    return () => clearInterval(interval);
  }, []);

  return (
    <Text color={bright ? COLORS.live : COLORS.textDim} bold>
      {' \uD83D\uDD34 LIVE '}
    </Text>
  );
}

export interface ScoreState {
  hype: number;       // 0-100
  chaos: number;      // 0-100
  streak: number;     // consecutive successful ops
  peakStreak: number; // highest streak this session

  edits: number;
  commands: number;
  errors: number;

  lastHypeTime: number;  // epoch ms of last hype change
  lastChaosTime: number; // epoch ms of last chaos change
}

export function initialScoreState(): ScoreState {
  return {
    hype: 0,
    chaos: 0,
    streak: 0,
    peakStreak: 0,
    edits: 0,
    commands: 0,
    errors: 0,
    lastHypeTime: 0,
    lastChaosTime: 0,
  };
}

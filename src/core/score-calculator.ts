import type { ScoreState } from '../types/scores.js';
import type { SessionEvent } from '../types/events.js';
import type { CommentaryTone } from '../types/commentary.js';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function streakMultiplier(streak: number): number {
  if (streak >= 10) return 2;
  if (streak >= 5) return 1.5;
  return 1;
}

/**
 * Apply a raw session event to the score state.
 * Returns a new state (immutable).
 */
export function applyEvent(state: ScoreState, event: SessionEvent, now: number): ScoreState {
  const s = { ...state };
  const mult = streakMultiplier(s.streak);

  switch (event.kind) {
    case 'session_started':
      s.hype = clamp(s.hype + 15 * mult, 0, 100);
      s.lastHypeTime = now;
      break;

    case 'tool_result_ok':
      s.hype = clamp(s.hype + 3 * mult, 0, 100);
      s.lastHypeTime = now;
      s.streak += 1;
      s.commands += 1;
      break;

    case 'tool_result_error':
      s.chaos = clamp(s.chaos + 20, 0, 100);
      s.lastChaosTime = now;
      s.streak = 0;
      s.errors += 1;
      break;

    case 'tool_rejected':
      s.chaos = clamp(s.chaos + 25, 0, 100);
      s.lastChaosTime = now;
      s.streak = 0;
      s.errors += 1;
      break;

    case 'bash_complete':
      if (event.exitCode === 0) {
        s.hype = clamp(s.hype + 2 * mult, 0, 100);
        s.lastHypeTime = now;
        s.streak += 1;
        s.commands += 1;
      } else {
        s.chaos = clamp(s.chaos + 15, 0, 100);
        s.lastChaosTime = now;
        s.streak = 0;
        s.errors += 1;
      }
      break;

    case 'file_written':
      s.hype = clamp(s.hype + 5 * mult, 0, 100);
      s.lastHypeTime = now;
      s.streak += 1;
      s.edits += 1;
      break;

    case 'file_edited':
      s.hype = clamp(s.hype + 3 * mult, 0, 100);
      s.lastHypeTime = now;
      s.streak += 1;
      s.edits += 1;
      break;

    case 'context_health':
      if (event.status === 'critical') {
        s.chaos = clamp(s.chaos + 10, 0, 100);
        s.lastChaosTime = now;
      }
      break;

    default:
      // Events without score impact (user_prompt, assistant_text, etc.)
      break;
  }

  s.peakStreak = Math.max(s.peakStreak, s.streak);
  return s;
}

/**
 * Apply a commentary tone bonus to the score state.
 */
export function applyTone(state: ScoreState, tone: CommentaryTone, now: number): ScoreState {
  const s = { ...state };

  switch (tone) {
    case 'hype':
      s.hype = clamp(s.hype + 8, 0, 100);
      s.lastHypeTime = now;
      break;
    case 'shock':
      s.hype = clamp(s.hype + 12, 0, 100);
      s.chaos = clamp(s.chaos + 5, 0, 100);
      s.lastHypeTime = now;
      s.lastChaosTime = now;
      break;
    case 'panic':
      s.chaos = clamp(s.chaos + 15, 0, 100);
      s.lastChaosTime = now;
      break;
    case 'sass':
    case 'chill':
      // No score impact
      break;
  }

  return s;
}

const HYPE_IDLE_MS = 5000;
const CHAOS_IDLE_MS = 10000;
const HYPE_DECAY_PER_SEC = 2;
const CHAOS_DECAY_PER_SEC = 1;

/**
 * Apply time-based decay. Call this every ~1s.
 * Hype decays 2/sec after 5s idle, Chaos decays 1/sec after 10s idle.
 */
export function applyDecay(state: ScoreState, now: number, deltaSec: number): ScoreState {
  const s = { ...state };

  if (s.hype > 0 && now - s.lastHypeTime >= HYPE_IDLE_MS) {
    s.hype = clamp(s.hype - HYPE_DECAY_PER_SEC * deltaSec, 0, 100);
  }

  if (s.chaos > 0 && now - s.lastChaosTime >= CHAOS_IDLE_MS) {
    s.chaos = clamp(s.chaos - CHAOS_DECAY_PER_SEC * deltaSec, 0, 100);
  }

  return s;
}

/**
 * Format the streak as a combo string.
 */
export function formatCombo(streak: number): string {
  if (streak < 2) return '';
  if (streak >= 20) return `x${streak} ULTRA COMBO`;
  if (streak >= 10) return `x${streak} COMBO!!`;
  return `x${streak} COMBO`;
}

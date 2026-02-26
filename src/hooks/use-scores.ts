import { useState, useEffect, useCallback, useRef } from 'react';
import { applyEvent, applyTone, applyDecay } from '../core/score-calculator.js';
import { initialScoreState } from '../types/scores.js';
import type { ScoreState } from '../types/scores.js';
import type { SessionEvent } from '../types/events.js';
import type { CommentaryTone } from '../types/commentary.js';

interface UseScoresResult {
  scores: ScoreState;
  handleEvent: (event: SessionEvent) => void;
  handleTone: (tone: CommentaryTone) => void;
}

export function useScores(): UseScoresResult {
  const [scores, setScores] = useState<ScoreState>(initialScoreState);
  const scoresRef = useRef(scores);
  scoresRef.current = scores;

  // Decay timer — runs every 1s
  useEffect(() => {
    const interval = setInterval(() => {
      setScores((prev) => applyDecay(prev, Date.now(), 1));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleEvent = useCallback((event: SessionEvent) => {
    setScores((prev) => applyEvent(prev, event, Date.now()));
  }, []);

  const handleTone = useCallback((tone: CommentaryTone) => {
    setScores((prev) => applyTone(prev, tone, Date.now()));
  }, []);

  return { scores, handleEvent, handleTone };
}

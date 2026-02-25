import { describe, it, expect } from 'vitest';
import { extractProjectName, extractProjectNameFromCwd } from '../src/utils/project-name.js';
import { timeAgo, formatTime } from '../src/utils/time-ago.js';

describe('extractProjectName', () => {
  it('extracts last segment from Claude Code project dir', () => {
    expect(extractProjectName('-Users-vignesh-babyshark')).toBe('babyshark');
  });

  it('handles nested project paths', () => {
    expect(extractProjectName('-Users-vignesh-trading-nautilus')).toBe('nautilus');
  });

  it('handles single-segment names', () => {
    expect(extractProjectName('-myproject')).toBe('myproject');
  });

  it('returns input for edge case with no dashes', () => {
    expect(extractProjectName('foo')).toBe('foo');
  });
});

describe('extractProjectNameFromCwd', () => {
  it('extracts last path component', () => {
    expect(extractProjectNameFromCwd('/Users/vignesh/openclaw')).toBe('openclaw');
  });

  it('handles trailing slashes gracefully', () => {
    expect(extractProjectNameFromCwd('/Users/vignesh/openclaw/')).toBe('openclaw');
  });
});

describe('timeAgo', () => {
  it('returns "just now" for very recent dates', () => {
    expect(timeAgo(new Date())).toBe('just now');
  });

  it('returns seconds for < 60s', () => {
    const d = new Date(Date.now() - 30_000);
    expect(timeAgo(d)).toBe('30s ago');
  });

  it('returns minutes for < 60min', () => {
    const d = new Date(Date.now() - 5 * 60_000);
    expect(timeAgo(d)).toBe('5m ago');
  });

  it('returns hours for < 24h', () => {
    const d = new Date(Date.now() - 3 * 3600_000);
    expect(timeAgo(d)).toBe('3h ago');
  });

  it('returns days for >= 24h', () => {
    const d = new Date(Date.now() - 48 * 3600_000);
    expect(timeAgo(d)).toBe('2d ago');
  });
});

describe('formatTime', () => {
  it('returns HH:MM:SS format', () => {
    const d = new Date('2026-02-25T13:05:22');
    const result = formatTime(d);
    expect(result).toMatch(/^\d{2}:\d{2}:\d{2}$/);
  });
});

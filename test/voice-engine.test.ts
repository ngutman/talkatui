import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { VoiceEngine } from '../src/core/voice-engine.js';

describe('VoiceEngine', () => {
  let originalKey: string | undefined;

  beforeEach(() => {
    originalKey = process.env['ELEVENLABS_API_KEY'];
  });

  afterEach(() => {
    if (originalKey !== undefined) {
      process.env['ELEVENLABS_API_KEY'] = originalKey;
    } else {
      delete process.env['ELEVENLABS_API_KEY'];
    }
  });

  it('init returns false when no API key is set', () => {
    delete process.env['ELEVENLABS_API_KEY'];
    const engine = new VoiceEngine();
    expect(engine.init()).toBe(false);
    expect(engine.isAvailable).toBe(false);
  });

  it('init returns true when API key is set', () => {
    process.env['ELEVENLABS_API_KEY'] = 'test-key';
    const engine = new VoiceEngine();
    expect(engine.init()).toBe(true);
    expect(engine.isAvailable).toBe(true);
  });

  it('starts disabled', () => {
    process.env['ELEVENLABS_API_KEY'] = 'test-key';
    const engine = new VoiceEngine();
    engine.init();
    expect(engine.isEnabled).toBe(false);
  });

  it('can be enabled and disabled', () => {
    process.env['ELEVENLABS_API_KEY'] = 'test-key';
    const engine = new VoiceEngine();
    engine.init();
    engine.enable();
    expect(engine.isEnabled).toBe(true);
    engine.disable();
    expect(engine.isEnabled).toBe(false);
  });

  it('toggle flips enabled state', () => {
    process.env['ELEVENLABS_API_KEY'] = 'test-key';
    const engine = new VoiceEngine();
    engine.init();
    expect(engine.toggle()).toBe(true);
    expect(engine.toggle()).toBe(false);
  });

  it('cannot enable without API key', () => {
    delete process.env['ELEVENLABS_API_KEY'];
    const engine = new VoiceEngine();
    engine.init();
    engine.enable();
    expect(engine.isEnabled).toBe(false);
  });

  it('accepts custom voice ID', () => {
    process.env['ELEVENLABS_API_KEY'] = 'test-key';
    const engine = new VoiceEngine({ voiceId: 'custom-voice' });
    engine.init();
    expect(engine.isAvailable).toBe(true);
  });

  it('speak does nothing when disabled', () => {
    process.env['ELEVENLABS_API_KEY'] = 'test-key';
    const engine = new VoiceEngine();
    engine.init();
    // Should not throw
    engine.speak('Hello world');
    expect(engine.isSpeaking).toBe(false);
  });

  it('destroy cleans up', () => {
    process.env['ELEVENLABS_API_KEY'] = 'test-key';
    const engine = new VoiceEngine();
    engine.init();
    engine.enable();
    engine.destroy();
    expect(engine.isEnabled).toBe(false);
    expect(engine.isAvailable).toBe(false);
  });
});

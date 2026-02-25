import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';

export interface VoiceEngineConfig {
  voiceId?: string;
}

// Default to an energetic, hyped sports announcer voice
const DEFAULT_VOICE_ID = 'IKne3meq5aSn9XLyUdCD';  // "Charlie" - deep, confident, energetic, hyped

/**
 * Speaks commentary text aloud using ElevenLabs TTS.
 * Gracefully degrades if ELEVENLABS_API_KEY is not set.
 */
export class VoiceEngine {
  private client: ElevenLabsClient | null = null;
  private voiceId: string;
  private enabled = false;
  private speaking = false;
  private queue: string[] = [];
  private maxQueueSize = 3;

  constructor(config?: VoiceEngineConfig) {
    this.voiceId = config?.voiceId ?? DEFAULT_VOICE_ID;
  }

  /**
   * Initialize the ElevenLabs client. Returns true if API key is available.
   */
  init(): boolean {
    const apiKey = process.env['ELEVENLABS_API_KEY'];
    if (!apiKey) {
      return false;
    }

    this.client = new ElevenLabsClient({ apiKey });
    return true;
  }

  get isEnabled(): boolean {
    return this.enabled;
  }

  get isSpeaking(): boolean {
    return this.speaking;
  }

  get isAvailable(): boolean {
    return this.client !== null;
  }

  enable(): void {
    if (this.client) {
      this.enabled = true;
    }
  }

  disable(): void {
    this.enabled = false;
    this.queue = [];
  }

  toggle(): boolean {
    if (this.enabled) {
      this.disable();
    } else {
      this.enable();
    }
    return this.enabled;
  }

  setVoiceId(voiceId: string): void {
    this.voiceId = voiceId;
  }

  /**
   * Queue commentary text for speech. Skips if backlogged.
   */
  speak(text: string): void {
    if (!this.enabled || !this.client) return;

    // Skip if too backlogged - commentary should be current, not stale
    if (this.queue.length >= this.maxQueueSize) {
      // Drop oldest queued items to keep commentary fresh
      this.queue = this.queue.slice(-1);
    }

    this.queue.push(text);

    if (!this.speaking) {
      void this.processQueue();
    }
  }

  private async processQueue(): Promise<void> {
    if (this.speaking || !this.client) return;

    while (this.queue.length > 0 && this.enabled) {
      const text = this.queue.shift()!;
      this.speaking = true;

      try {
        const audio = await this.client.textToSpeech.convert(this.voiceId, {
          text,
          modelId: 'eleven_turbo_v2_5',
        });

        // Play the audio using the built-in play helper
        const { play } = await import('@elevenlabs/elevenlabs-js');
        await play(audio);
      } catch {
        // Silently skip failed TTS - don't crash the app for voice issues
      } finally {
        this.speaking = false;
      }
    }
  }

  destroy(): void {
    this.disable();
    this.client = null;
  }
}

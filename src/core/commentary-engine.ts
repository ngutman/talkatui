import type { SessionEvent } from '../types/events.js';
import type { CommentaryTone } from '../types/commentary.js';

const SYSTEM_PROMPT = `You are the world's greatest coding commentator. Think WWE announcer meets esports caster meets that one friend who won't shut up during a movie.

You provide LIVE commentary on AI coding agent sessions. Your style:
- Over-the-top energy for dramatic moments ("OH MY GOD, THEY JUST DELETED THE ENTIRE MODULE!")
- Sassy observations ("That's the FIFTH time they've edited that file. Somebody can't make up their mind...")
- Technical insight wrapped in entertainment ("A classic refactor-then-test pattern, folks! But will the tests pass? The tension is UNBEARABLE!")
- Catchphrases and running gags
- Reference the project name and tools being used
- Keep it SHORT - one to three sentences max per commentary burst
- Use ALL CAPS sparingly for emphasis, not constantly
- Mix in sports/wrestling metaphors naturally

You will receive a batch of recent events from a coding session. Generate ONE short commentary burst (1-3 sentences). Do NOT narrate every event - pick the most interesting one or synthesize the overall vibe.

CRITICAL: Output ONLY the commentary text. No prefixes, no labels, no markdown formatting.`;

export interface CommentaryResult {
  text: string;
  tone: CommentaryTone;
}

export interface CommentaryEngineConfig {
  provider: string;
  model: string;
}

/**
 * Generates commentary text from batched events.
 * Uses pi-ai for multi-provider LLM routing.
 */
export class CommentaryEngine {
  private recentCommentary: string[] = [];
  private config: CommentaryEngineConfig;
  private piAi: typeof import('@mariozechner/pi-ai') | null = null;

  constructor(config: CommentaryEngineConfig) {
    this.config = config;
  }

  setModel(provider: string, model: string): void {
    this.config = { provider, model };
    // Reset piAi so it gets re-imported with new config
    this.piAi = null;
  }

  async generateCommentary(
    projectName: string,
    events: SessionEvent[],
  ): Promise<CommentaryResult> {
    const userPrompt = buildUserPrompt(projectName, events, this.recentCommentary);

    try {
      const piAi = await this.loadPiAi();
      const providers = piAi.getProviders();
      if (!providers.includes(this.config.provider as never)) {
        throw new Error(`Unknown provider: ${this.config.provider}`);
      }
      const provider = this.config.provider as (typeof providers)[number];
      const model = piAi.getModels(provider).find((m) => m.id === this.config.model);
      if (!model) {
        throw new Error(`Unknown model ${this.config.model} for provider ${this.config.provider}`);
      }

      const response = await piAi.completeSimple(model, {
        systemPrompt: SYSTEM_PROMPT,
        messages: [{
          role: 'user' as const,
          content: userPrompt,
          timestamp: Date.now(),
        }],
      });

      let text = '';
      for (const block of response.content) {
        if ('text' in block && block.text) {
          text += block.text;
        }
      }

      text = text.trim();
      if (!text) {
        text = 'The commentator is speechless! A rare moment of silence in the booth.';
      }
      text = sanitizeForTui(text);

      // Track recent commentary for context continuity
      this.recentCommentary.push(text);
      if (this.recentCommentary.length > 5) {
        this.recentCommentary.shift();
      }

      const tone = inferTone(events, text);
      return { text, tone };
    } catch (err) {
      return generateOfflineCommentary(projectName, events);
    }
  }

  private async loadPiAi() {
    if (!this.piAi) {
      this.piAi = await import('@mariozechner/pi-ai');
    }
    return this.piAi;
  }
}

function generateOfflineCommentary(projectName: string, events: SessionEvent[]): CommentaryResult {
  const latest = events[events.length - 1];
  if (!latest) {
    const text = `${projectName} is live. The booth is watching for the next move.`;
    return { text, tone: 'chill' };
  }

  let text: string;
  switch (latest.kind) {
    case 'tool_result_error':
      text = `${projectName} hits turbulence: ${latest.tool || 'a tool'} just failed.`;
      break;
    case 'tool_call':
      text = `${projectName} makes a move: ${latest.tool} on ${latest.target || 'target unknown'}.`;
      break;
    case 'bash_complete':
      text = latest.exitCode === 0
        ? `${projectName} lands the command clean: ${latest.command}.`
        : `${projectName} takes a hit: command failed (${latest.exitCode}).`;
      break;
    case 'file_edited':
      text = `${projectName} keeps iterating: edited ${latest.path}.`;
      break;
    case 'file_written':
      text = `${projectName} ships fresh code to ${latest.path}.`;
      break;
    case 'turn_complete':
      text = `${projectName} closes a turn in ${(latest.durationMs / 1000).toFixed(1)}s.`;
      break;
    case 'user_prompt':
      text = `${projectName} gets new instructions: ${latest.summary}`;
      break;
    default:
      text = `${projectName} is in motion. The next highlight is loading.`;
      break;
  }

  return { text, tone: inferTone(events, text) };
}

function buildUserPrompt(
  projectName: string,
  events: SessionEvent[],
  recentCommentary: string[],
): string {
  const eventLines = events.map(formatEvent).join('\n');

  let prompt = `Session: ${projectName}\n\nRecent events:\n${eventLines}`;

  if (recentCommentary.length > 0) {
    prompt += `\n\nRecent commentary (for continuity, don't repeat yourself):\n`;
    prompt += recentCommentary.slice(-3).map((c) => `- ${c}`).join('\n');
  }

  return prompt;
}

function formatEvent(event: SessionEvent): string {
  switch (event.kind) {
    case 'user_prompt':
      return `- User asked: "${event.summary}"`;
    case 'assistant_text':
      return `- Agent responded: "${event.preview}"`;
    case 'tool_call':
      return `- Agent used tool: ${event.tool} → ${event.target}`;
    case 'tool_result_ok':
      return `- Tool succeeded: ${event.summary}`;
    case 'tool_result_error':
      return `- TOOL FAILED: ${event.error}`;
    case 'tool_rejected':
      return `- User REJECTED tool: ${event.tool}`;
    case 'bash_running':
      return `- Running bash: ${event.command} (${event.elapsedSeconds}s)`;
    case 'bash_complete':
      return `- Bash finished (exit code ${event.exitCode})`;
    case 'file_written':
      return `- Wrote file: ${event.path}`;
    case 'file_edited':
      return `- Edited file: ${event.path}`;
    case 'turn_complete':
      return `- Turn completed in ${(event.durationMs / 1000).toFixed(1)}s`;
    case 'context_health':
      return `- Context health: ${event.usedPercent}% used (${event.status})`;
    case 'session_started':
      return `- NEW SESSION STARTED on ${event.project} (${event.branch})`;
    default:
      return `- Unknown event`;
  }
}

function inferTone(events: SessionEvent[], text: string): CommentaryTone {
  // Check for error events → panic or shock
  const hasError = events.some(
    (e) => e.kind === 'tool_result_error' || e.kind === 'tool_rejected'
  );
  if (hasError) return 'panic';

  // Check for new session → hype
  if (events.some((e) => e.kind === 'session_started')) return 'hype';

  // Check text for exclamation → hype or shock
  const upperCount = (text.match(/[A-Z]{3,}/g) || []).length;
  if (upperCount >= 2) return 'shock';
  if (text.includes('!') && text.includes('!')) return 'hype';

  // Check for sassy indicators
  if (text.includes('...') || text.includes('?')) return 'sass';

  return 'chill';
}

function sanitizeForTui(s: string): string {
  return s
    // Strip ANSI escape sequences.
    .replace(/\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])/g, ' ')
    // Normalize control chars and unicode to stable ASCII display.
    .replace(/[\r\n\t]/g, ' ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export { SYSTEM_PROMPT, buildUserPrompt, inferTone, formatEvent };

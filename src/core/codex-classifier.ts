import type { SessionEvent } from '../types/events.js';

/**
 * Classify a raw Codex JSONL line into a domain SessionEvent.
 */
export function classifyCodexLine(raw: string): SessionEvent | null {
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  const ts = (parsed['timestamp'] as string) || new Date().toISOString();
  const type = parsed['type'] as string;
  const payload = parsed['payload'] as Record<string, unknown> | undefined;

  if (!payload) return null;

  if (type === 'session_meta') {
    const cwd = (payload['cwd'] as string) || '';
    const git = payload['git'] as Record<string, unknown> | undefined;
    const branch = (git?.['branch'] as string) || 'unknown';
    return { kind: 'session_started', project: cwd, branch, model: '', ts };
  }

  if (type === 'event_msg') {
    const eventType = payload['type'] as string;

    if (eventType === 'user_message') {
      const message = (payload['message'] as string) || 'User message';
      return { kind: 'user_prompt', summary: truncate(message, 100), ts };
    }

    if (eventType === 'task_started') {
      return { kind: 'user_prompt', summary: 'Task started', ts };
    }

    if (eventType === 'task_complete') {
      const lastMsg = payload['last_agent_message'] as string | null;
      const preview = lastMsg ? truncate(lastMsg, 100) : 'Task complete';
      return { kind: 'turn_complete', durationMs: 0, ts };
    }

    return null;
  }

  if (type === 'response_item') {
    const role = payload['role'] as string;
    const itemType = payload['type'] as string;

    if (role === 'user' && itemType === 'message') {
      const content = payload['content'] as Array<Record<string, unknown>> | undefined;
      if (content) {
        for (const block of content) {
          if (block['type'] === 'input_text') {
            const text = (block['text'] as string) || '';
            // Skip environment context blocks
            if (text.includes('<environment_context>')) return null;
            return { kind: 'user_prompt', summary: truncate(text, 100), ts };
          }
        }
      }
      return null;
    }

    // Function calls (tool use)
    if (itemType === 'function_call') {
      const name = (payload['name'] as string) || 'unknown';
      const args = (payload['arguments'] as string) || '';
      let target = '';
      try {
        const parsedArgs = JSON.parse(args);
        target = truncate(
          parsedArgs['command'] || parsedArgs['file_path'] || parsedArgs['query'] || args,
          60
        );
      } catch {
        target = truncate(args, 60);
      }
      return { kind: 'tool_call', tool: name, target, ts };
    }

    if (itemType === 'function_call_output') {
      const output = (payload['output'] as string) || '';
      const isError = output.toLowerCase().includes('error') || output.toLowerCase().includes('failed');
      if (isError) {
        return { kind: 'tool_result_error', tool: '', error: truncate(output, 100), ts };
      }
      return { kind: 'tool_result_ok', tool: '', summary: truncate(output, 80), ts };
    }

    // Assistant text
    if (role === 'assistant' && itemType === 'message') {
      const content = payload['content'] as Array<Record<string, unknown>> | undefined;
      if (content) {
        for (const block of content) {
          if (block['type'] === 'output_text') {
            return { kind: 'assistant_text', preview: truncate((block['text'] as string) || '', 100), ts };
          }
        }
      }
      return null;
    }

    return null;
  }

  if (type === 'token_count') {
    // Skip token count events - not interesting for commentary
    return null;
  }

  if (type === 'turn_context') {
    // Skip turn context - not interesting for commentary
    return null;
  }

  return null;
}

function truncate(s: string, max: number): string {
  const clean = s.replace(/\n/g, ' ').trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 3) + '...';
}

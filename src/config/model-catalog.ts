export type ProviderId = 'anthropic' | 'openai' | 'google' | 'offline';

export interface ModelOption {
  provider: ProviderId;
  model: string;
  recommended?: boolean;
}

export const MODEL_CATALOG: Record<ProviderId, ModelOption[]> = {
  anthropic: [
    { provider: 'anthropic', model: 'claude-haiku-4-5-20251001', recommended: true },
    { provider: 'anthropic', model: 'claude-sonnet-4-6' },
    { provider: 'anthropic', model: 'claude-opus-4-6' },
  ],
  openai: [
    { provider: 'openai', model: 'gpt-5-nano', recommended: true },
    { provider: 'openai', model: 'gpt-5-mini', recommended: true },
    { provider: 'openai', model: 'gpt-4o-mini', recommended: true },
    { provider: 'openai', model: 'gpt-4.1-mini' },
    { provider: 'openai', model: 'gpt-5.1' },
  ],
  google: [
    { provider: 'google', model: 'gemini-2.5-flash-lite', recommended: true },
    { provider: 'google', model: 'gemini-2.5-flash', recommended: true },
    { provider: 'google', model: 'gemini-2.5-pro' },
  ],
  offline: [
    { provider: 'offline', model: 'offline-local', recommended: true },
  ],
};

const PROVIDER_ORDER: ProviderId[] = ['anthropic', 'openai', 'google', 'offline'];

export function flattenModelCatalog(): ModelOption[] {
  const flat: ModelOption[] = [];
  for (const provider of PROVIDER_ORDER) {
    flat.push(...MODEL_CATALOG[provider]);
  }
  return flat;
}

export function findModelOptionIndex(options: ModelOption[], provider: string, model: string): number {
  const idx = options.findIndex((o) => o.provider === provider && o.model === model);
  return idx >= 0 ? idx : 0;
}


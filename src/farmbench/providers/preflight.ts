/** Performs cheap provider checks before a scored run starts. */
import type { ProviderAdapter, ProviderRequest } from './types.ts';

export interface ProviderPreflightResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
  readonly metadata: {
    readonly provider: string;
    readonly model: string;
    readonly checkedAt: string;
  };
}

/** Checks credentials and basic invocation support without exposing secrets. */
export async function preflightProvider(
  adapter: ProviderAdapter,
  model: string,
  request: ProviderRequest = {
    model,
    prompt: 'FarmBench provider preflight.',
    maxTokens: 1,
  },
): Promise<ProviderPreflightResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  try {
    const response = await adapter.invoke(request);
    if (response.model.length === 0) {
      warnings.push('provider did not return a model identifier');
    }
    if (response.tokensUsed < 0) {
      warnings.push('provider returned a negative token count');
    }
  } catch (error) {
    errors.push(
      error instanceof Error ? error.message : 'provider preflight failed',
    );
  }
  return {
    ok: errors.length === 0,
    errors,
    warnings,
    metadata: {
      provider: adapter.name,
      model,
      checkedAt: new Date().toISOString(),
    },
  };
}

export const providerPreflight = preflightProvider;
export const checkProvider = preflightProvider;

/** Supplies a deterministic mock agent provider for tests and local benchmark runs. */
import {
  type ProviderAdapter,
  type ProviderDiscoveryOptions,
  type ProviderModel,
  type ProviderPreflight,
  type ProviderRequest,
  type ProviderResponse,
  requestFingerprint,
} from './types.ts';

// @lat: [[providers#Providers#Adapters#Deterministic test adapters]]
/** Deterministic in-process mock provider for tests and local benchmark runs. */
export class MockProvider implements ProviderAdapter {
  readonly name = 'mock';
  private readonly models: readonly ProviderModel[];

  constructor(models: readonly ProviderModel[] = []) {
    this.models = models;
  }

  /** Returns a deterministic placeholder response for provider-independent testing. */
  async invoke(request: ProviderRequest): Promise<ProviderResponse> {
    const tokensUsed = Math.min(
      request.prompt.length,
      request.maxTokens ?? 100,
    );
    return {
      // A valid fenced-call envelope keeps the mock usable in a day loop; the
      // prompt echo stays in a side field so tests can still identify the reply.
      text: JSON.stringify({
        calls: [],
        note: `mock response to: ${request.prompt.slice(0, 40)}`,
      }),
      model: request.model,
      tokensUsed,
      usage: {
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: tokensUsed,
      },
      latencyMs: 0,
      finishReason: 'stop',
      toolCalls: [],
      promptFingerprint: requestFingerprint(request),
    };
  }

  /** Reports optional deterministic model metadata for context checks. */
  async listModels(
    _options?: ProviderDiscoveryOptions,
  ): Promise<readonly ProviderModel[]> {
    return this.models;
  }

  /** Reports that the mock adapter is always available. */
  async preflight(
    _options?: ProviderDiscoveryOptions,
  ): Promise<ProviderPreflight> {
    return {
      ok: true,
      provider: this.name,
      message: 'deterministic mock adapter',
    };
  }
}

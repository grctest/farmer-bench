/** Supplies a deterministic mock agent provider for tests and local benchmark runs. */
import type {
  ProviderAdapter,
  ProviderRequest,
  ProviderResponse,
} from './types.ts';

export class MockProvider implements ProviderAdapter {
  readonly name = 'mock';
  /** Returns a deterministic placeholder response for provider-independent testing. */
  async invoke(request: ProviderRequest): Promise<ProviderResponse> {
    const tokensUsed = Math.min(
      request.prompt.length,
      request.maxTokens ?? 100,
    );
    return {
      text: `mock response to: ${request.prompt.slice(0, 40)}`,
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
    };
  }
}

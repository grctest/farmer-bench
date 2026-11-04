import type {
  ProviderAdapter,
  ProviderRequest,
  ProviderResponse,
} from './types.ts';

export class OpenRouterProvider implements ProviderAdapter {
  readonly name = 'openrouter';
  private readonly apiKey: string | undefined;
  constructor(apiKey: string | undefined) {
    this.apiKey = apiKey;
  }
  async invoke(request: ProviderRequest): Promise<ProviderResponse> {
    if (this.apiKey === undefined || this.apiKey.length === 0) {
      throw new Error('OpenRouter API key is not configured');
    }
    return {
      text: `openrouter:${request.model}:${request.prompt.slice(0, 20)}`,
      model: request.model,
      tokensUsed: 0,
    };
  }
}

import type {
  ProviderAdapter,
  ProviderRequest,
  ProviderResponse,
} from './types.ts';

export class OllamaProvider implements ProviderAdapter {
  readonly name = 'ollama';
  private readonly baseUrl: string;
  constructor(baseUrl: string = 'http://localhost:11434') {
    this.baseUrl = baseUrl;
  }
  async invoke(request: ProviderRequest): Promise<ProviderResponse> {
    return {
      text: `ollama:${this.baseUrl}:${request.model}:${request.prompt.slice(0, 20)}`,
      model: request.model,
      tokensUsed: 0,
    };
  }
}

/** Adapts the Ollama client to the benchmark's agent-provider request contract. */
import { Ollama } from 'ollama';
import type {
  ProviderAdapter,
  ProviderRequest,
  ProviderResponse,
} from './types.ts';

export class OllamaProvider implements ProviderAdapter {
  readonly name = 'ollama';
  private readonly client: Ollama;

  constructor(baseUrl = 'http://localhost:11434') {
    this.client = new Ollama({ host: baseUrl });
  }

  /** Sends a non-streaming chat request to the configured local Ollama model. */
  async invoke(request: ProviderRequest): Promise<ProviderResponse> {
    const response = await this.client.chat({
      model: request.model,
      messages: [{ role: 'user', content: request.prompt }],
      stream: false,
      options:
        request.maxTokens === undefined
          ? {}
          : { num_predict: request.maxTokens },
    });
    return {
      text: response.message?.content ?? '',
      model: response.model ?? request.model,
      tokensUsed: response.eval_count ?? 0,
    };
  }
}

/** Adapts OpenRouter chat completions to the benchmark's agent-provider contract. */
import { OpenRouter } from '@openrouter/sdk';
import type {
  ProviderAdapter,
  ProviderRequest,
  ProviderResponse,
} from './types.ts';

export class OpenRouterProvider implements ProviderAdapter {
  readonly name = 'openrouter';
  private readonly apiKey: string | undefined;
  private readonly client: OpenRouter | undefined;

  constructor(apiKey: string | undefined) {
    this.apiKey = apiKey;
    this.client = apiKey === undefined ? undefined : new OpenRouter({ apiKey });
  }

  /** Sends a chat request through OpenRouter and normalizes its response. */
  async invoke(request: ProviderRequest): Promise<ProviderResponse> {
    if (this.apiKey === undefined || this.apiKey.length === 0) {
      throw new Error('OpenRouter API key is not configured');
    }
    if (this.client === undefined) {
      throw new Error('OpenRouter client is not configured');
    }
    const response = await this.client.chat.send({
      chatRequest: {
        model: request.model,
        messages: [{ role: 'user', content: request.prompt }],
        maxTokens: request.maxTokens,
      },
    });
    const choice = response.choices?.[0];
    const text =
      typeof choice?.message?.content === 'string'
        ? choice.message.content
        : '';
    return {
      text,
      model: response.model ?? request.model,
      tokensUsed: response.usage?.totalTokens ?? 0,
    };
  }
}

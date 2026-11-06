/** Defines provider request, response, and capability types shared by agent adapters. */
export interface ProviderRequest {
  readonly model: string;
  readonly prompt: string;
  readonly maxTokens?: number;
}

export interface ProviderResponse {
  readonly text: string;
  readonly model: string;
  readonly tokensUsed: number;
}

export interface ProviderAdapter {
  readonly name: string;
  invoke(request: ProviderRequest): Promise<ProviderResponse>;
}

/** Defines provider request, response, and capability types shared by agent adapters. */

export interface ProviderTool {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: Record<string, unknown>;
}

export interface ProviderRequest {
  readonly model: string;
  readonly prompt: string;
  readonly maxTokens?: number;
  readonly temperature?: number;
  readonly tools?: readonly ProviderTool[];
  readonly timeoutMs?: number;
}

export interface ProviderUsage {
  readonly promptTokens: number;
  readonly completionTokens: number;
  readonly totalTokens: number;
}

export interface ProviderResponse {
  readonly text: string;
  readonly model: string;
  readonly tokensUsed: number;
  readonly usage: ProviderUsage;
  readonly latencyMs: number;
  readonly finishReason: string;
  readonly toolCalls: readonly { name: string; args: unknown }[];
}

export type ProviderErrorCode =
  | 'NOT_CONFIGURED'
  | 'AUTH'
  | 'MODEL_NOT_FOUND'
  | 'RATE_LIMIT'
  | 'TIMEOUT'
  | 'CONTEXT_OVERFLOW'
  | 'UNKNOWN';

/** Classified provider failure with a stable machine-readable code. */
export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly provider: string;
  readonly retryable: boolean;

  constructor(
    code: ProviderErrorCode,
    provider: string,
    message: string,
    retryable = false,
  ) {
    super(message);
    this.name = 'ProviderError';
    this.code = code;
    this.provider = provider;
    this.retryable = retryable;
  }
}

/** Maps HTTP/status failures onto the provider error taxonomy. */
export function classifyProviderError(
  provider: string,
  error: unknown,
): ProviderError {
  const message = error instanceof Error ? error.message : String(error);
  const status = (error as { status?: unknown })?.status;
  const code = (error as { code?: unknown })?.code;
  const text = `${String(status ?? '')} ${String(code ?? '')} ${message}`;
  if (/401|403|unauthorized|forbidden|api key|api_key/i.test(text)) {
    return new ProviderError('AUTH', provider, message, false);
  }
  if (/404|not.?found|no such model|unknown model/i.test(text)) {
    return new ProviderError('MODEL_NOT_FOUND', provider, message, false);
  }
  if (/429|rate.?limit|quota|too many requests/i.test(text)) {
    return new ProviderError('RATE_LIMIT', provider, message, true);
  }
  if (/timeout|timed out|ETIMEDOUT|abort/i.test(text)) {
    return new ProviderError('TIMEOUT', provider, message, true);
  }
  if (/context|too long|maximum context|token limit/i.test(text)) {
    return new ProviderError('CONTEXT_OVERFLOW', provider, message, false);
  }
  return new ProviderError('UNKNOWN', provider, message, false);
}

export interface ProviderModel {
  readonly id: string;
  readonly contextTokens: number;
  readonly supportsTools: boolean;
}

export interface ProviderPreflight {
  readonly ok: boolean;
  readonly provider: string;
  readonly message: string;
}

export interface ProviderAdapter {
  readonly name: string;
  invoke(request: ProviderRequest): Promise<ProviderResponse>;
  listModels?(): Promise<readonly ProviderModel[]>;
  preflight?(): Promise<ProviderPreflight>;
}

/** Zeroed usage record for adapters that report only a total. */
export function usageFromTotal(totalTokens: number): ProviderUsage {
  const total =
    Number.isFinite(totalTokens) && totalTokens > 0 ? totalTokens : 0;
  return {
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: Math.round(total),
  };
}

/** Splits a total into prompt/completion shares when only the total is known. */
export function splitUsage(
  promptTokens: number | undefined,
  completionTokens: number | undefined,
  totalTokens: number | undefined,
): ProviderUsage {
  const prompt =
    Number.isFinite(promptTokens) && (promptTokens ?? 0) > 0
      ? (promptTokens as number)
      : 0;
  const completion =
    Number.isFinite(completionTokens) && (completionTokens ?? 0) > 0
      ? (completionTokens as number)
      : 0;
  const total =
    Number.isFinite(totalTokens) && (totalTokens ?? 0) > 0
      ? (totalTokens as number)
      : prompt + completion;
  return {
    promptTokens: Math.round(prompt),
    completionTokens: Math.round(completion),
    totalTokens: Math.round(total),
  };
}

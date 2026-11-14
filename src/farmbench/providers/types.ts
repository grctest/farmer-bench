/** Defines provider request, response, and capability types shared by agent adapters. */
import { canonicalHash } from '../core/canonical.ts';

/** Structured provider tool exchanged between types callers. */
export interface ProviderTool {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: Record<string, unknown>;
}

/** Structured provider request exchanged between types callers. */
export interface ProviderRequest {
  readonly model: string;
  readonly prompt: string;
  readonly maxTokens?: number;
  readonly temperature?: number;
  readonly tools?: readonly ProviderTool[];
  readonly timeoutMs?: number;
  /** Operator cancellation; adapters must stop waiting when it aborts. */
  readonly signal?: AbortSignal;
}

/** Structured provider usage exchanged between types callers. */
export interface ProviderUsage {
  readonly promptTokens: number;
  readonly completionTokens: number;
  readonly totalTokens: number;
}

/** Structured provider response exchanged between types callers. */
export interface ProviderResponse {
  readonly text: string;
  readonly model: string;
  readonly tokensUsed: number;
  readonly usage: ProviderUsage;
  readonly latencyMs: number;
  readonly finishReason: string;
  readonly toolCalls: readonly { name: string; args: unknown }[];
  /** Hash of the prompt the adapter reports it actually sent, when available. */
  readonly promptFingerprint?: string;
}

/** Named provider error code variant used across types. */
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

/** Returns the canonical fingerprint for a prompt without exposing its text. */
export function promptFingerprint(prompt: string): string {
  return canonicalHash({ prompt });
}

/** Removes configured credentials and common token shapes from diagnostics. */
export function redactProviderText(
  value: string,
  secrets: readonly string[] = [],
): string {
  let result = value;
  for (const secret of secrets) {
    if (secret.length > 0) {
      result = result.replaceAll(secret, '[REDACTED]');
    }
  }
  return result
    .replace(/sk-or-[A-Za-z0-9_-]{8,}/g, '[REDACTED]')
    .replace(/sk-ant-[A-Za-z0-9_-]{8,}/g, '[REDACTED]')
    .replace(/ghp_[A-Za-z0-9]{8,}/g, '[REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]');
}

/** Maps HTTP/status failures onto the provider error taxonomy. */
export function classifyProviderError(
  provider: string,
  error: unknown,
): ProviderError {
  const message = redactProviderText(
    error instanceof Error ? error.message : String(error),
  );
  const status = (error as { status?: unknown })?.status;
  const numericStatus = typeof status === 'number' ? status : undefined;
  if (numericStatus === 401 || numericStatus === 403) {
    return new ProviderError('AUTH', provider, message, false);
  }
  if (numericStatus === 404) {
    return new ProviderError('MODEL_NOT_FOUND', provider, message, false);
  }
  if (numericStatus === 429) {
    return new ProviderError('RATE_LIMIT', provider, message, true);
  }
  if (numericStatus === 408 || numericStatus === 504) {
    return new ProviderError('TIMEOUT', provider, message, true);
  }
  if (
    numericStatus === 400 &&
    /context|too long|maximum context|token limit/i.test(message)
  ) {
    return new ProviderError('CONTEXT_OVERFLOW', provider, message, false);
  }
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

/** Structured provider model exchanged between types callers. */
export interface ProviderModel {
  readonly id: string;
  readonly contextTokens: number;
  readonly supportsTools: boolean;
}

/** Structured provider preflight exchanged between types callers. */
export interface ProviderPreflight {
  readonly ok: boolean;
  readonly provider: string;
  readonly message: string;
}

/** Structured provider adapter exchanged between types callers. */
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

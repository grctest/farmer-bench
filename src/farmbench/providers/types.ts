/** Defines provider request, response, and capability types shared by agent adapters. */
import { match } from 'ts-pattern';
import { canonicalHash } from '../core/canonical.ts';
import type { providerAttribution } from '../runner/failure-classification.ts';

/** Provider ids accepted by the benchmark CLI and the operator API. */
export const PROVIDER_IDS = [
  'mock',
  'scripted',
  'openrouter',
  'opencode',
  'ollama',
] as const;

/** Named provider variant used across provider selection. */
export type ProviderId = (typeof PROVIDER_IDS)[number];

/** Structured provider tool exchanged between types callers. */
export interface ProviderTool {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: Record<string, unknown>;
}

/** One model-requested tool call, with the provider call id when available. */
export interface ProviderToolCall {
  readonly id?: string;
  readonly name: string;
  readonly args: unknown;
}

/** One conversation turn, canonical across provider adapters. */
export interface ProviderMessage {
  readonly role: 'system' | 'user' | 'assistant' | 'tool';
  readonly content: string;
  /** Assistant tool calls; adapters render them in their native shape. */
  readonly toolCalls?: readonly ProviderToolCall[];
  /** For role 'tool': the assistant call id this result answers. */
  readonly toolCallId?: string;
  /** For role 'tool': the tool name (Ollama matches results by name). */
  readonly toolName?: string;
}

// @lat: [[providers#Providers#Provider contract]]
/** Structured provider request exchanged between types callers. */
export interface ProviderRequest {
  readonly model: string;
  readonly prompt: string;
  /**
   * Full conversation for session-mode calls. When present, adapters send
   * these messages instead of the single `prompt` user message; `prompt`
   * remains the newest rendered turn for evidence and legacy callers.
   */
  readonly messages?: readonly ProviderMessage[];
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
  readonly toolCalls: readonly ProviderToolCall[];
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

export type ProviderAttribution = 'provider' | 'agent' | 'harness';

export interface ProviderErrorAttribution {
  readonly attributableTo: ProviderAttribution;
  readonly rationale: string;
}

export const PROVIDER_ATTRIBUTION_LABELS: Readonly<
  Record<ProviderAttribution, string>
> = {
  provider: 'Provider fault',
  agent: 'Agent fault',
  harness: 'Harness fault',
};

export function attributionLabelFor(code: ProviderErrorCode): string {
  return match(code)
    .with(
      'RATE_LIMIT',
      'TIMEOUT',
      'UNKNOWN',
      'AUTH',
      'MODEL_NOT_FOUND',
      () => PROVIDER_ATTRIBUTION_LABELS.provider,
    )
    .with('CONTEXT_OVERFLOW', () => PROVIDER_ATTRIBUTION_LABELS.agent)
    .with('NOT_CONFIGURED', () => PROVIDER_ATTRIBUTION_LABELS.harness)
    .exhaustive();
}

export type ProviderAttributionAudit = ReturnType<typeof providerAttribution>;

// @lat: [[error-model#Error model#Provider failures]]
/** Classified provider failure with a stable machine-readable code. */
export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly provider: string;
  readonly retryable: boolean;
  /** Server-advertised retry delay when available (milliseconds). */
  readonly retryAfterMs?: number;

  constructor(
    code: ProviderErrorCode,
    provider: string,
    message: string,
    retryable = false,
    retryAfterMs?: number,
  ) {
    super(message);
    this.name = 'ProviderError';
    this.code = code;
    this.provider = provider;
    this.retryable = retryable;
    if (retryAfterMs !== undefined && Number.isFinite(retryAfterMs)) {
      this.retryAfterMs = Math.max(0, Math.round(retryAfterMs));
    }
  }
}

/** Returns the canonical fingerprint for a prompt without exposing its text. */
export function promptFingerprint(prompt: string): string {
  return canonicalHash({ prompt });
}

/**
 * Returns the canonical fingerprint for one provider request.
 *
 * Adapters echo this value so the session can detect a prompt mismatch. The
 * conversation is hashed in its canonical form, so adapters that render the
 * same messages differently on the wire still agree on the fingerprint.
 */
export function requestFingerprint(
  request: Pick<ProviderRequest, 'prompt' | 'messages'>,
): string {
  return canonicalHash(
    request.messages === undefined
      ? { prompt: request.prompt }
      : { prompt: request.prompt, messages: request.messages },
  );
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

/** Reads Retry-After seconds/date from common provider error shapes. */
function readRetryAfterMs(
  error: unknown,
  nowMs: number = Date.now(),
): number | undefined {
  const record =
    error !== null && typeof error === 'object'
      ? (error as Record<string, unknown>)
      : undefined;
  if (record === undefined) return undefined;
  const headers = record['headers'];
  const raw =
    record['retryAfter'] ??
    record['retry_after'] ??
    (headers !== null && typeof headers === 'object'
      ? (headers as Record<string, unknown>)['retry-after']
      : undefined);
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw > 1000 ? raw : raw * 1000;
  }
  if (typeof raw !== 'string') return undefined;
  const seconds = Number(raw);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(raw);
  return Number.isNaN(date) ? undefined : Math.max(0, date - nowMs);
}

/** Maps HTTP/status failures onto the provider error taxonomy. */
export function classifyProviderError(
  provider: string,
  error: unknown,
  nowMs: number = Date.now(),
): ProviderError {
  if (error instanceof ProviderError) return error;
  const objectMessage = (error as { message?: unknown } | null | undefined)
    ?.message;
  const message = redactProviderText(
    error instanceof Error
      ? error.message
      : typeof objectMessage === 'string'
        ? objectMessage
        : String(error),
  );
  const retryAfterMs = readRetryAfterMs(error, nowMs);
  const status = (error as { status?: unknown })?.status;
  const numericStatus = typeof status === 'number' ? status : undefined;
  if (numericStatus === 401 || numericStatus === 403) {
    return new ProviderError('AUTH', provider, message, false, retryAfterMs);
  }
  if (numericStatus === 404) {
    return new ProviderError(
      'MODEL_NOT_FOUND',
      provider,
      message,
      false,
      retryAfterMs,
    );
  }
  if (numericStatus === 429) {
    return new ProviderError(
      'RATE_LIMIT',
      provider,
      message,
      true,
      retryAfterMs,
    );
  }
  if (numericStatus === 408 || numericStatus === 504) {
    return new ProviderError('TIMEOUT', provider, message, true, retryAfterMs);
  }
  if (
    numericStatus === 400 &&
    /context|too long|maximum context|token limit/i.test(message)
  ) {
    return new ProviderError(
      'CONTEXT_OVERFLOW',
      provider,
      message,
      false,
      retryAfterMs,
    );
  }
  const code = (error as { code?: unknown })?.code;
  const text = `${String(status ?? '')} ${String(code ?? '')} ${message}`;
  if (/401|403|unauthorized|forbidden|api key|api_key/i.test(text)) {
    return new ProviderError('AUTH', provider, message, false, retryAfterMs);
  }
  if (/404|not.?found|no such model|unknown model/i.test(text)) {
    return new ProviderError(
      'MODEL_NOT_FOUND',
      provider,
      message,
      false,
      retryAfterMs,
    );
  }
  if (/429|rate.?limit|quota|too many requests/i.test(text)) {
    return new ProviderError(
      'RATE_LIMIT',
      provider,
      message,
      true,
      retryAfterMs,
    );
  }
  if (/timeout|timed out|ETIMEDOUT|abort/i.test(text)) {
    return new ProviderError('TIMEOUT', provider, message, true, retryAfterMs);
  }
  if (/context|too long|maximum context|token limit/i.test(text)) {
    return new ProviderError(
      'CONTEXT_OVERFLOW',
      provider,
      message,
      false,
      retryAfterMs,
    );
  }
  return new ProviderError('UNKNOWN', provider, message, false, retryAfterMs);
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

/** Optional cancellation/timeout controls for provider discovery calls. */
export interface ProviderDiscoveryOptions {
  readonly signal?: AbortSignal;
  readonly timeoutMs?: number;
}

/** Structured provider adapter exchanged between types callers. */
export interface ProviderAdapter {
  readonly name: string;
  invoke(request: ProviderRequest): Promise<ProviderResponse>;
  listModels?(
    options?: ProviderDiscoveryOptions,
  ): Promise<readonly ProviderModel[]>;
  preflight?(options?: ProviderDiscoveryOptions): Promise<ProviderPreflight>;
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

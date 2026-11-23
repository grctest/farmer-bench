/** Shared provider transport: timeouts, abort propagation, and usage helpers.
 *
 * Both adapters previously shipped near-identical withTimeout wrappers; this
 * module owns the single implementation. Timeouts always apply (a default when
 * the request omits one) and operator aborts always reject, so an in-flight
 * inference request can never outlive its cancellation — a timed-out request
 * no longer consumes tokens, cost, or rate-limit quota unnoticed.
 *
 * Timeout ownership: the session-level wrapper is the scored-inference
 * deadline; adapter-level wrappers cover direct (non-session) calls.
 * Consolidation is deferred pending operator sign-off.
 */
import { ProviderError } from './types.ts';

// @lat: [[providers#Providers#Retries, telemetry, and evidence]]
/** Default inference-request bound applied when the request omits timeoutMs. */
export const DEFAULT_PROVIDER_TIMEOUT_MS = 120_000;

/** Resolves the effective timeout: explicit per-request value or the default. */
export function resolveTimeoutMs(timeoutMs: number | undefined): number {
  if (
    timeoutMs !== undefined &&
    Number.isSafeInteger(timeoutMs) &&
    timeoutMs > 0
  ) {
    return timeoutMs;
  }
  return DEFAULT_PROVIDER_TIMEOUT_MS;
}

/** Structured timeout options exchanged between transport callers. */
export interface ProviderTimeoutOptions {
  readonly timeoutMs?: number | undefined;
  readonly provider: string;
  /** Operator signal; aborts reject instead of resolving. */
  readonly signal?: AbortSignal | undefined;
  /** Runs when the timeout fires, before rejection (e.g. abort a controller). */
  readonly onTimeout?: () => void;
}

// @lat: [[providers#Providers#Adapters]]
/**
 * Races a provider promise against its timeout and operator abort.
 *
 * Timeout rejects with a retryable TIMEOUT ProviderError; operator abort
 * rejects with a non-retryable TIMEOUT naming the abort (callers map aborts
 * via the signal state, never the message). Any rejection leaves no live
 * timer behind. Cancellation stops only the promise tracked here; the
 * underlying adapter request stops only when the adapter passes the
 * abort signal into its transport/SDK call.
 */
export async function withProviderTimeout<T>(
  pending: Promise<T>,
  options: ProviderTimeoutOptions,
): Promise<T> {
  const timeoutMs = resolveTimeoutMs(options.timeoutMs);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let rejectRace: ((error: ProviderError) => void) | undefined;
  const onAbort = (): void => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    rejectRace?.(
      new ProviderError(
        'TIMEOUT',
        options.provider,
        `${options.provider} request aborted`,
        false,
      ),
    );
  };
  options.signal?.addEventListener('abort', onAbort);
  try {
    return await Promise.race([
      pending,
      new Promise<never>((_, reject) => {
        rejectRace = reject;
        if (options.signal?.aborted === true) {
          onAbort();
          return;
        }
        timer = setTimeout(() => {
          timer = undefined;
          try {
            options.onTimeout?.();
          } finally {
            reject(
              new ProviderError(
                'TIMEOUT',
                options.provider,
                `provider request timed out after ${timeoutMs}ms`,
                true,
              ),
            );
          }
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    options.signal?.removeEventListener('abort', onAbort);
  }
}

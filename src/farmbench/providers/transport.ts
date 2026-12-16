/** Shared provider transport: timeouts, abort propagation and usage helpers. This
 * is the single withTimeout implementation for both adapters: timeouts always apply
 * and operator aborts always reject, so a request never outlives its cancellation. */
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

// @lat: [[providers#Providers#Adapters#Shared transport and preflight]]
/**
 * Races a provider promise against its timeout and operator abort: a timeout rejects
 * with a retryable TIMEOUT, an abort with a non-retryable one (callers map aborts via
 * signal state, never the message), and no live timer is left behind.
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

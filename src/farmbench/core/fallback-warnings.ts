/** Run-scoped evidence for recoverable fallbacks that must not be silent. */
import { AsyncLocalStorage } from 'node:async_hooks';

/** One recoverable fallback warning attached to the current attempt. */
export interface FallbackWarning {
  readonly code: string;
  readonly source: string;
  readonly message: string;
}

const storage = new AsyncLocalStorage<FallbackWarning[]>();

// @lat: [[core-primitives#Core primitives#Numerics, errors, and fallbacks]]
// @lat: [[error-model#Error model#Fallback warnings]]
/** Runs a callback with a warning sink scoped to the current async context. */
export function withFallbackWarnings<T>(
  warnings: FallbackWarning[],
  fn: () => T,
): T {
  return storage.run(warnings, fn);
}

/** Records a recoverable fallback; no-op outside a scoped run. */
export function recordFallbackWarning(warning: FallbackWarning): void {
  storage.getStore()?.push(warning);
}

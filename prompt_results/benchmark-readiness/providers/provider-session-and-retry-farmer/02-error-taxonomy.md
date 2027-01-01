# Stage 2 — Error taxonomy

## Documented contract

`lat.md/providers.md#Provider contract` says `ProviderErrorCode` is a closed seven-value taxonomy (`NOT_CONFIGURED`, `AUTH`, `MODEL_NOT_FOUND`, `RATE_LIMIT`, `TIMEOUT`, `CONTEXT_OVERFLOW`, `UNKNOWN`); `classifyProviderError` maps 401/403→AUTH, 404→MODEL_NOT_FOUND, 429→RATE_LIMIT, 408/504→TIMEOUT, 400 with a context message→CONTEXT_OVERFLOW, with regex fallbacks on redacted text; only rate limits and timeouts are retryable; a parsed `Retry-After` is preserved.

## What works

- `src/farmbench/providers/types.ts#classifyProviderError` preserves an already-typed `ProviderError` (and its `retryable`/`retryAfterMs`), maps statuses as documented, applies regex fallbacks, and `readRetryAfterMs` reads seconds/date/`headers['retry-after']` against an injected `nowMs`.
- Probe (`/tmp/provider-probe2.ts`) with real `Error` objects:
  - 400 "context length exceeded" → `CONTEXT_OVERFLOW` (retryable=false)
  - 429 "too many" → `RATE_LIMIT` (retryable=true)
  - 401 "unauthorized" → `AUTH` (retryable=false)
  - 404 "no such model" → `MODEL_NOT_FOUND` (retryable=false)
  - 408 "timed out" → `TIMEOUT` (retryable=true)
  - 500 "boom" → `UNKNOWN` (retryable=false)
- Probe: `classifyProviderError('p', {status:429, headers:{'retry-after':'7'}})` → `retryAfterMs: 7000`.
- `provider-contract.test.ts` verifies classification and retryability for real adapter errors.

## Broken or missing

- **Low — plain-object messages are ignored.** `classifyProviderError` computes `message = error instanceof Error ? error.message : String(error)`. Passing `{status:400, message:'context too long'}` yields `"[object Object]"` and classifies as `UNKNOWN` instead of `CONTEXT_OVERFLOW` (probe `/tmp/provider-probe.ts`: fifth entry `UNKNOWN`). Real adapters currently throw `Error` instances, so this is latent.
- **Medium — `CONTEXT_OVERFLOW` from a provider is not preserved as a day outcome** (see stage 9).

## Fix

- In `classifyProviderError`, read `(error as {message?: unknown}).message` when `typeof` is string before falling back to `String(error)`.
- Return `result('context_overflow', 'context_overflow')` when the classified code is `CONTEXT_OVERFLOW` (Stage 9 fix).

# Stage 8 — Retries

## Documented contract

`lat.md/providers.md#Retries, telemetry, and evidence` says retries are opt-in via `maxProviderRetries` (default 0), bounded with exponential backoff from `providerRetryDelayMs`, only when the classified error is retryable and the operator has not aborted, and each retry gets a `:retryN` request id and is recorded separately.

## What works

- `src/farmbench/providers/session.ts#runProviderDay` computes `maxProviderRetries = Math.max(0, Math.floor(options.maxProviderRetries ?? 0))`, `retryable = classified.retryable && !aborted && providerAttempt < maxProviderRetries`, backoff `retryDelayMs * 2 ** providerAttempt` (at least `retryAfterMs`), and `sleepAbortable`.
- Probes (`/tmp/provider-probe.ts`, `/tmp/provider-retry-bound.ts`):
  - `maxProviderRetries: 0` + retryable RATE_LIMIT → `provider_failure`, `providerRetries:0`, `reqs:1`.
  - `maxProviderRetries: 2` + one RATE_LIMIT then no-ops → `completed`, `providerRetries:1`, `reqs:41`.
  - `maxProviderRetries: 2` + repeated RATE_LIMIT → `provider_failure`, `providerRetries:2`, `reqs:3`, `invocations:3` (bound respected: 2 retries, 3 attempts).
  - `maxProviderRetries: 3` with a pre-aborted signal → `interrupted`, `retries:0`, `reqs:0`, `invocations:0` (no retry on abort).
  - non-retryable `AUTH` with `maxProviderRetries: 3` → `provider_failure`, `providerRetries:0`, `reqs:1`.

## Broken or missing

- **Medium — a successful retry is not tagged with `:retryN`.** Failed attempts push a transcript row with `requestId: attemptRequestId` (`…:retryN`) and `retryAttempt`, but the eventual successful response pushes a transcript row using the base `requestId` (no `:retryN`) and no `retryAttempt`. Probe output for `retry(2)` shows the first row `err:RATE_LIMIT, retry:0, req:…:…-0` and the next row `err:null` with the same base request id. The docs say “each retry gets a `:retryN` request id and is recorded separately”.
- Low: the failed attempt's transcript entry sets `originalErrorCode` only on attempt 0 and `retryDelayMs` only on later attempts; on success there is no record of which retry attempt succeeded.

## Fix

- Track the final `attemptRequestId`/`providerAttempt` in `runProviderDay` and use it in the success transcript row (and add `retryAttempt` when `providerAttempt > 0`), so request ids in the transcript and telemetry match the notified/recorded attempts.

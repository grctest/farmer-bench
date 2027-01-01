# Stage 4 — Transport

## Documented contract

`lat.md/providers.md#Adapters#Shared transport and preflight` says `withProviderTimeout` races the pending call against the resolved timeout (an explicit positive integer or `DEFAULT_PROVIDER_TIMEOUT_MS` = 120,000 ms): an operator abort rejects immediately with a non-retryable `TIMEOUT`, a timeout runs `onTimeout` and rejects with a retryable `TIMEOUT`, and the timer and abort listener are always cleaned up.

## What works

- `src/farmbench/providers/transport.ts#resolveTimeoutMs` returns the explicit positive safe integer or `DEFAULT_PROVIDER_TIMEOUT_MS`.
- `src/farmbench/providers/transport.ts#withProviderTimeout` listens on the operator signal, clears the timer on abort, calls `onTimeout` before rejecting, and removes the listener in `finally`.
- Probe (`/tmp/provider-probe.ts`):
  - pre-aborted signal → `{code: TIMEOUT, retryable: false}`
  - `timeoutMs: 10` on a never-settling promise → `{code: TIMEOUT, retryable: true}`

## Broken or missing

- No defect found. `session.ts` composes the operator signal with an attempt controller (`AbortSignal.any`) and passes `onTimeout` to abort the underlying SDK request.

## Fix

- None required.

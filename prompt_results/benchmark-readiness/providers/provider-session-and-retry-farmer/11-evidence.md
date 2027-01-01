# Stage 11 — Evidence

## What was run

- Deterministic in-process probes with `ScriptedProvider` and `MockProvider` (no live provider or network):
  - `/tmp/provider-probe.ts`: normal day, retry 0 vs 2, non-retryable AUTH, malformed/empty text, span/conversation-mode, abort vs timeout, classify matrix.
  - `/tmp/provider-probe2.ts`: Error-based classification matrix, provider `CONTEXT_OVERFLOW`, harness fault via checkpoint throw, prompt-budget floor.
  - `/tmp/provider-retry-bound.ts`: retry bound (2 retries → 3 attempts), pre-aborted signal.
- Focused tests:
  - `tests/unit/providers/prompt-budget-truncation.test.ts` — pass.
  - `tests/unit/providers/provider-contract.test.ts` — most pass; one floor test hit the 5 s test timeout (ran ~21 s).
  - `tests/unit/providers/provider-telemetry.test.ts` — pass.
  - `tests/unit/providers/session-day-loop.test.ts` — did not complete in the 150 s window (suite is slow); the harness-failure test is referenced from its source.

## Broken or missing

- No dedicated scripted test for the retry policy bound or the provider `CONTEXT_OVERFLOW` day outcome in the committed unit suite (the probes cover both ad-hoc).
- `session-day-loop.test.ts` is slow enough that the default test timeout/overall run is fragile.

## Fix

- Add small deterministic tests for: maxProviderRetries bound (3 attempts), non-retryable code not retried, aborted signal skips retry, and provider `CONTEXT_OVERFLOW` → `context_overflow` day outcome.
- Raise timeouts for the slow provider tests or shrink their fixtures.

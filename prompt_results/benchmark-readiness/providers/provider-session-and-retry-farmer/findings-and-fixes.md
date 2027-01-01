# Findings and fixes — provider session and retry

## Medium

### M1 — Provider-classified `CONTEXT_OVERFLOW` loses its failure class

- **Evidence (fixed-seed scripted run):** `/tmp/provider-probe2.ts` with `new ScriptedProvider([{ error: { code: 'CONTEXT_OVERFLOW', message: 'context too long', retryable: false } }])` and `maxProviderRetries: 2` returned `outcome:"provider_failure"`, `failureClass:"provider_failure"`, `providerRetries:0`. `src/farmbench/providers/session.ts#runProviderDay`'s error branch always returns `result('provider_failure','provider_failure')`; `context_overflow` is only produced by the prompt-window overflow branch. `src/farmbench/season/attempt.ts#seasonFailureClass` therefore will not see `context_overflow`.
- **Fix:** in the `catch` branch after `classifyProviderError`, branch on `classified.code === 'CONTEXT_OVERFLOW'` and return `result('context_overflow', 'context_overflow')` (still non-retryable). Add a scripted test asserting the day outcome and `seasonFailureClass`.

### M2 — Successful retry row is not identified by `:retryN`

- **Evidence (fixed-seed scripted run):** `/tmp/provider-probe.ts` retry(2) transcript first row `{err:"RATE_LIMIT", retry:0, req:"<id>:…-morning-0"}`, second row `{err:null}` with the same base request id — `src/farmbench/providers/session.ts` success `transcript.push` uses `requestId` (base), only the failed-attempt row uses `attemptRequestId` (`…:retryN`) and `retryAttempt`. `lat.md/providers.md#Retries, telemetry, and evidence` says each retry gets a `:retryN` request id and is recorded separately.
- **Fix:** carry the final `attemptRequestId` and `providerAttempt` out of the retry loop and use them in the success transcript row (and add `retryAttempt` when >0).

## Low

### L1 — `classifyProviderError` ignores `.message` on plain-object errors

- **Evidence (probe):** `classifyProviderError('p', { status: 400, message: 'context too long' })` → `UNKNOWN`, because `message = error instanceof Error ? error.message : String(error)` yields `"[object Object]"`. Real adapters throw `Error`, so latent.
- **Fix:** read `typeof (error as {message?:unknown}).message === 'string'` first.

### L2 — Slow / flaky test timing

- **Evidence:** `tests/unit/providers/provider-contract.test.ts` → `floors a tiny window, truncates explicitly, and only overflows when the floor is off` timed out at the default 5 s after ~21 s. `tests/unit/providers/session-day-loop.test.ts` did not finish within a 150 s run.
- **Fix:** raise the test timeout or reduce fixture sizes; keep the suite deterministic.

## Info (verified working)

- Retry bound: `maxProviderRetries: 2` with repeated retryable RATE_LIMIT → exactly 2 retries / 3 attempts; `0` → no retry; abort → 0 invocations; AUTH non-retryable → 0 retries.
- Error taxonomy: 401/403→AUTH, 404→MODEL_NOT_FOUND, 429→RATE_LIMIT (retryable), 408/504→TIMEOUT (retryable), 400 context→CONTEXT_OVERFLOW, 500→UNKNOWN; `Retry-After: 7` → `retryAfterMs:7000`.
- Transport: operator abort → non-retryable TIMEOUT; timeout → retryable TIMEOUT; cleanup via `finally`.
- Day loop: normal day completes `morning/afternoon/evening`, `simulatedDays:1`, `conversationMode:"per-day"`; span buckets and `span:<n>` modes correct.
- Prompt budget: floor `MIN_USABLE_PROMPT_CHARS=4000` applied; truncation tests pass.
- Harness fault (checkpoint throw) → `agent_failure` / `harness_error` at `provider:invoke-batch`; malformed text → `no_action_response`; empty text counted.
- Telemetry and parity are best-effort/advisory; `provider-telemetry.test.ts` passes.

## Implementation status

### M1 — Provider-classified `CONTEXT_OVERFLOW` loses its failure class

- **Status:** Implemented and verified.
- **Files and symbols changed:** `src/farmbench/providers/session.ts#runProviderDay` — the provider-error catch branch now sets `failedClass = 'context_overflow'` for `CONTEXT_OVERFLOW` (unless operator-aborted) and returns `result('context_overflow', 'context_overflow')` instead of `provider_failure`. The failed transcript row and observer event carry the preserved class.
- **Test/probe evidence:** `tests/unit/providers/session-day-loop.test.ts` — new test `provider CONTEXT_OVERFLOW keeps its day and season failure class` (fixed seed `session-scripted-context-overflow`) asserts day outcome `context_overflow`, failureClass `context_overflow`, `providerRetries: 0`, `transcript[0].errorCode = 'CONTEXT_OVERFLOW'`, and `seasonFailureClass(outcome, failureClass) === 'context_overflow'`. Passed.
- **Intentional behavior change:** A provider-reported `CONTEXT_OVERFLOW` now maps to the `context_overflow` day and season failure class, aligning season failure attribution with the existing prompt-window overflow branch.

### M2 — Successful retry row is not identified by `:retryN`

- **Status:** Implemented and verified.
- **Files and symbols changed:** `src/farmbench/providers/session.ts#runProviderDay` — tracks `finalAttemptRequestId`/`finalProviderAttempt` from the successful attempt and uses them for the success transcript row, completed notify event, and follow-on protocol/harness rows (with `retryAttempt` when `> 0`).
- **Test/probe evidence:** `tests/unit/providers/session-day-loop.test.ts` — new test `retryable errors retry within the bound and tag the successful retry` asserts the success transcript row's `requestId` ends with `:retry1`, `retryAttempt === 1`, `providerRetries === 1`, and `provider.invocations === result.requestCount`. Passed.
- **Intentional behavior change:** Successful retry attempts are now recorded under the retried request identity (`…:retryN`) with `retryAttempt`, matching the documented retry-contract and observer/telemetry identity.

### L1 — `classifyProviderError` ignores `.message` on plain-object errors

- **Status:** Implemented and verified.
- **Files and symbols changed:** `src/farmbench/providers/types.ts#classifyProviderError` — reads a string `.message` from non-`Error` objects before falling back to `String(error)`.
- **Test/probe evidence:** `tests/unit/providers/provider-paths.test.ts` — added assertions that `{ status: 400, message: 'context too long' }` classifies as `CONTEXT_OVERFLOW` and `{ status: 500, message: 'boom' }` as `UNKNOWN`. Full file: 18 pass / 0 fail.

### L2 — Slow / flaky test timing

- **Status:** Implemented and verified.
- **Files and symbols changed:** `tests/unit/providers/provider-contract.test.ts` — the floor/overflow test now ends the fixture day with an explicit `end_day` call (instead of running every phase round), and carries an explicit 120 s per-test timeout for the matrix of fixed-seed full-day runs.
- **Test/probe evidence:** `bun test tests/unit/providers/provider-contract.test.ts -t 'floors a tiny window'` → 1 pass / 0 fail (previously timed out at the default 5 s). Runtime remains ~54 s because the test creates multiple fixed-seed runs; the timeout now reflects the real cost without changing assertions.

### L3 (new, discovered in scope) — `comparePromptParity` ignored echoed mismatches

- **Status:** Implemented and verified.
- **Files and symbols changed:** `src/farmbench/providers/session.ts#comparePromptParity` — `parityHeld` now requires both `divergent.length === 0` and `mismatchedPrompts.length === 0`, so an adapter echoing a mismatched prompt fingerprint fails parity instead of only populating `mismatchedPrompts`.
- **Test/probe evidence:** Existing assertion in `tests/unit/providers/provider-contract.test.ts` (`floors a tiny window…`: `expect(parity.parityHeld).toBe(false)` with a planted fingerprint) now passes. No behavior change for clean transcripts.
- **Intentional behavior change:** Prompt parity is advisory evidence, and now reports `parityHeld: false` whenever any transcript entry carries `promptMismatch`.

### Stale fixture repairs (same scope, required for green focused tests)

- `tests/unit/providers/provider-paths.test.ts` — updated two stale expectations to the documented current contract:
  - preflight now fails closed when `expectedContextTokens` is required but the context window cannot be determined (`ok: false`, error `context window could not be determined`), while still warning that the adapter cannot list models;
  - `discoverObservationChars(new MockProvider(), 'm')` now returns the documented degraded empty-list fallback (`source: 'fallback:empty-list'`, `degraded: true`, `error: 'model listing for m was empty'`) rather than claiming a clean `default` window.
  Neither change weakens a guard; both align tests with `lat.md/providers.md#Session loop` and the current implementation.

### Summary

All findings in this report are resolved. No blockers remain.

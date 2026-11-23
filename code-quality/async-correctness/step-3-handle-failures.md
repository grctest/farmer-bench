# Step 3 — Handle failures with typed errors

Map transport/HTTP failures to `ProviderError` / `classifyProviderError` and
harness faults to `HarnessError`, preserving retry hints. This document records
what the code does today and the one contract break found. No code was changed.

## 3.1 The typed error model (source-verified)

- `providers/types.ts:45-79` — `ProviderErrorCode` union and `class ProviderError`
  with `code`, `provider`, `retryable`, and optional `retryAfterMs`
  (`:60-61`, set at `:75-77`). This is the stable machine-readable failure type.
- `providers/types.ts:104-126` — `readRetryAfterMs` reads `retryAfter`,
  `retry_after`, or `headers['retry-after']`; numeric and HTTP-date shapes are
  supported, with `Date.now()` used only for absolute-date conversion (`:125`).
- `providers/types.ts:129-211` — `classifyProviderError(provider, error)` maps
  numeric HTTP `status` (401/403→AUTH, 404→MODEL_NOT_FOUND, 429→RATE_LIMIT,
  408/504→TIMEOUT, 400+context→CONTEXT_OVERFLOW) and then message/code regexes
  (`:177-209`), defaulting to `UNKNOWN` (`:210`).
- `core/errors.ts` — `HarnessError` marks programming faults that must fail an
  attempt (per `lat.md/error-model.md#Error taxonomy`). `season/attempt.ts:480-482`
  throws `HarnessError` when the provider loop fails to advance the horizon.
- `runner/failure-classification.ts#classifyFailure` folds provider evidence
  into attempt-level failure classes; `season/attempt.ts:77-91` `seasonFailureClass`
  maps `DayOutcome` onto the published taxonomy.

## 3.2 Where classification happens

| Layer | Site | Behavior |
|---|---|---|
| OpenRouter adapter | `providers/openrouter.ts:85-168` (`invoke`), `:176-205` (`listModels`) | `catch`: `if (error instanceof ProviderError) throw error; throw classifyProviderError(this.name, error);` (`:164-167`, `:201-204`). NOT_CONFIGURED thrown directly (`:86-99`). |
| Ollama adapter | `providers/ollama.ts:70-140` (`invoke`), `:148-179` (`listModels`) | Same rethrow-if-typed / classify-otherwise pattern (`:136-139`, `:175-178`). `preflight` (`:182-204`) returns `ok:false` rather than throwing. |
| Session retry seam | `providers/session.ts:632-654` await, `:678-767` catch | `const classified = classifyProviderError(adapter.name, error);` at **`:679`**; decides `failedClass` from `isAborted(options.signal)` (`:695-697`), records typed transcript evidence (`:712-750`), retries only when `classified.retryable && !aborted && providerAttempt < maxProviderRetries` (`:752-755`), and backoffs with `Math.max(backoffMs, classified.retryAfterMs ?? 0)` (`:763-766`). |
| Batch failure | `providers/session.ts:818-867` | A thrown `invokeBatch` is mapped to `agent_failure` with the error message as `errorCode`; `notify('completed')` is deliberately emitted only after the batch succeeds (`:869-880`). |
| Harness recovery | `season/attempt.ts:676-709` | Best-effort snapshot/score/close in separate `try` blocks, then `throw new AttemptHarnessFailure(error, {providerName, openingState})` (`:705-708`). `AttemptHarnessFailure` extends `Error` (`:93-117`). |
| Harness manifest | `season/orchestration.ts:369-392`, `:421-439` | Catches `AttemptHarnessFailure`, records `harness_error`, and builds a sealed non-rankable manifest via `recordHarnessFailure` / `fallbackHarnessManifest`. |

## 3.3 Finding — `classifyProviderError` is not idempotent (F-01, High)

`classifyProviderError` has **no** `instanceof ProviderError` short-circuit
(`types.ts:129-211`). Because adapters already classify before throwing, the
session's call at `session.ts:679` re-classifies an already-typed error. The
rewritten `ProviderError` is built from the message/status/code text and loses
the original `retryable` and `retryAfterMs` fields.

Read-only runtime probe (no repo file touched):

```
input:  { code: "TIMEOUT", retryable: false }
output: { code: "TIMEOUT", retryable: true, name: "ProviderError" }
rate out: { code: "RATE_LIMIT", retryable: true, retryAfterMs: undefined }
```

The probe passed `new ProviderError('TIMEOUT','openrouter','openrouter request
aborted', false)` and `new ProviderError('RATE_LIMIT','openrouter','rate
limited', true, 5000)` through `classifyProviderError`.

**Effect:**

1. A server-advertised `retryAfterMs` produced at the adapter boundary is
   dropped before the backoff at `session.ts:763-766`, so
   `lat.md/providers.md#Retries, telemetry, and evidence` ("Retryability and
   retry-after drive retries") is not honored on the seam that actually
   schedules retries.
2. A non-retryable operator-abort TIMEOUT from `transport.ts:60-67` is
   reclassified as `retryable: true`. Today this is masked by the independent
   `isAborted(options.signal)` guards at `session.ts:752-758` and `:695-697`, so
   no abort is actually retried — but the typed contract is violated and any
   future consumer that trusts `classified.retryable` alone would retry an
   aborted request.

**Proposed fix (text only; see F-01):** add
`if (error instanceof ProviderError) return error;` at the start of
`classifyProviderError` (`types.ts:132`). This preserves both hints, leaves
HTTP/transport classification unchanged, and makes the already-present
`instanceof ProviderError` checks in both adapters the single classification
point. Add a regression test in `tests/unit/providers/` pinning idempotence for
both cases above; no live provider is needed.

## 3.4 Related observation — nested timeout wrappers (F-02)

`OpenRouterProvider.invoke` (`openrouter.ts:127-132`) and `OllamaProvider.invoke`
(`ollama.ts:107-112`) each wrap their SDK promise in `withProviderTimeout`, while
`session.ts:632-654` wraps the whole `adapter.invoke` again. Two timers and two
abort listeners exist per scored request. Both layers clear state in `finally`
(`transport.ts:96-99`), so this is not a leak, but the "single implementation"
claim in `transport.ts:1-8` is only half-true: the implementation is single, the
application is doubled. Proposed ownership decision is recorded as **F-02**.

## 3.5 Verdict

Rejections are handled, typed, and produce bounded evidence everywhere in the
audited paths; harness faults use `HarnessError`/`AttemptHarnessFailure`. One
real contract defect remains (F-01) plus one redundancy (F-02). Both are
proposed fixes only.

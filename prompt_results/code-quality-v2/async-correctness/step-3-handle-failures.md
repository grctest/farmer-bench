# Step 3 — Handle failures with typed errors

Spec §3.3: map transport/HTTP failures to `ProviderError`/`classifyProviderError`
and harness faults to `HarnessError`, using retry hints where defined.

## 3.1 Provider failures — typed and now idempotent (verified fixed)

- `ProviderError` carries `code`, `provider`, `retryable`, optional
  `retryAfterMs` (`providers/types.ts:56-79`). `classifyProviderError` maps
  Auth/NotFound/RateLimit/Timeout/ContextOverflow/Unknown from status and
  message shapes (`:131-216`) and **short-circuits an already typed error at
  `:137`** (`if (error instanceof ProviderError) return error;`). The earlier
  audit's top finding is genuinely fixed: `retryAfterMs` and a non-retryable
  abort now survive the session seam.
- Both adapters classify before throwing and rethrow typed errors unchanged:
  `openrouter.ts:164-167,201-204` and `ollama.ts:136-139,175-178`.
- `withProviderTimeout` (`providers/transport.ts:52-104`) rejects with a
  retryable `ProviderError('TIMEOUT', …, true)` on deadline (`:83-97`) and a
  **non-retryable** `ProviderError('TIMEOUT', …, false)` on operator abort
  (`:59-72`); listeners/timers are removed in `finally` (`:100-103`).
- The session catch classifies once (`:701-702`), records bounded, typed
  transcript evidence (`errorCode`, `failureClass`, `timedOut`,
  `operatorAborted`, `underlyingAborted`; `:735-773`), decides retryability
  with `classified.retryable && !isAborted(options.signal) && attempt < max`
  (`:775-778`), and backs off with
  `Math.max(backoffMs, classified.retryAfterMs ?? 0)` (`:786-789`).
- `readRetryAfterMs` (`providers/types.ts:104-129`) converts numeric
  seconds/milliseconds and HTTP-date strings; the `Date.now()` at `:127-128`
  is the correct use of wall clock for an absolute server date and is evidence
  only. No timing enters state or a hash here.

## 3.2 Harness faults — typed at the dispatcher boundary

`invokeToolCore` catches handler exceptions, calls `classifyToolError`
(`tools/tool-codes.ts:665-679`), and pushes a bounded `HarnessFault` for real
programming faults (`runner/dispatcher.ts:1390-1407`, with `pushHarnessError`
at `:871-878` using `harnessFaultFrom`/`appendHarnessFault` from
`core/errors.ts:183-203`). `runProviderDay` checks `session.harnessErrors`
after the loop and returns `('agent_failure','harness_error')`
(`providers/session.ts:970-972`). `seasonFailureClass` preserves
`harness_error` (`season/attempt.ts:80-94`).

## 3.3 Remaining gaps

### A-03 — `invokeBatch` throw path is untyped (Medium)

`session.ts:843-890` wraps `await invokeBatch(...)`. Its catch does:

```ts
const batchErrorCode =
  error instanceof Error ? error.message : 'INVALID_BATCH';   // :847-848
...
return result('agent_failure', 'agent_failure');              // :889
```

Problems: (1) the raw message string becomes the published `errorCode` at
`:883` instead of a member of the closed tool-code vocabulary; (2) an internal
dispatcher/programming fault (for example from `observationWithSessionContext`,
`boundToolResultData`, or `snapshotSessionMutable`, which sit outside the
handler `try` at `dispatcher.ts:1384-1407`) is classified as `agent_failure`,
never `harness_error`, so `session.harnessErrors` stays empty and the loop's
harness check at `:970-972` is bypassed by the early return.

Proposed fix (text only): import `classifyToolError` from
`tools/tool-codes.ts` and `appendHarnessFault`/`harnessFaultFrom` from
`core/errors.ts`; in the catch use `const classified = classifyToolError(error)`,
set `errorCode: classified.code`, call
`appendHarnessFault(session.harnessErrors, harnessFaultFrom(error,
'invokeBatch'))` when `classified.harness`, and return
`result('agent_failure', classified.harness ? 'harness_error' :
'agent_failure')`. Keep `batchErrorCode` as message text only if needed in the
bounded `responsePreview`; do not change successful result values.

### A-04 — recovery failures in `executeAttemptInner` are swallowed (Medium-Low)

`season/attempt.ts:741-769` has three bare `catch {}` blocks: snapshot recovery
(`:751-753`), `failManagedRun` (`:761-763`), and `opened.close()` (`:766-768`).
Each comment says "Preserve the original harness failure", but the second
failure is discarded entirely — no `HarnessFault`, no field on
`AttemptHarnessFailure` (`:96-120`), so a run that could not be marked failed or
whose lock could not be released is invisible to `recordProgress` at
`orchestration.ts:369-392` and to `recordHarnessFailure` at
`season/attempt.ts:194-254`.

Proposed fix (text only): capture each recovery error with
`harnessFaultFrom(error, 'failManagedRun'|'close'|'recoverySnapshot')`, append
to a local `recoveryFaults: HarnessFault[]`, attach it to
`AttemptHarnessFailure` as an optional `recoveryFaults` field, and have
`recordHarnessFailure` add a bounded `harnessErrors` entry. Do not retry,
reseed, or change the primary failure class.

### Note — preflight/evidence failure strings (Low / accepted)

`preflightModels` (`orchestration.ts:501-538`) converts adapter construction
and preflight throws into `SeasonModelPreflight.errors` strings via
`error.message`, and `preflightProvider` does the same through `diagnostic`
(`providers/preflight.ts:230-238` → `classifyProviderError`). These are
diagnostic evidence, not state or hashes; classification is typed at
`classifyProviderError`. The one hash-side consequence is covered by A-01
(`preflight` is in `SCORED_ATTEMPT_FIELDS`).

## 3.4 Out-of-scope blockers

- Live OpenRouter/Ollama transport failures cannot be exercised without operator
  authorization; all conclusions here are from adapter code and offline seams.
- Fixing A-03/A-04 requires source edits and tests — explicitly out of scope
  for this analysis-only request.

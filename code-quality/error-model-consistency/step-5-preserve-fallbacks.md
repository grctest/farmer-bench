# Step 5 — Preserve fallbacks and bounded harness faults

This step verifies that recoverable degradations still travel as warnings and
that harness faults remain bounded, rather than being converted into hard
failures or silently dropped. **No fix is required in this step** — it is the
"verified working" section of the audit.

## 5.1 Fallback warnings are scoped and propagated

- `withFallbackWarnings` (`core/fallback-warnings.ts:16-21`) runs a callback with
  an `AsyncLocalStorage<FallbackWarning[]>` sink; `recordFallbackWarning`
  (`:24-26`) pushes into that sink and is a no-op outside a scoped run.
- The attempt boundary scopes the sink once:
  `season/attempt.ts:343-354` creates `const warnings: FallbackWarning[] = []`
  and wraps `executeAttemptInner` in `withFallbackWarnings(warnings, …)`.
- Producers are intact:
  - `engine/crop-operations.ts:608` (fallback crop calculation),
  - `engine/compliance.ts:260` (compliance estimate fallback),
  - `engine/spatial/grid-tick.ts:848` (spatial/LOD degradation).
- `lat.md/error-model.md:33-37` and `lat.md/core-primitives.md:31-35` describe
  this path as "degradations recorded as warnings rather than swallowed"; the
  source matches the docs.

## 5.2 Harness faults are typed and bounded

- `HarnessFault` (`core/errors.ts:156-160`) is a typed `{ at, message, stack? }`
  record; `harnessFaultFrom` (`:176-187`) builds it from an `unknown` throw via
  `errorMessage`, truncating the stack at 1,024 chars.
- `MAX_HARNESS_FAULTS = 32` (`:163`) and `appendHarnessFault` (`:190-196`)
  shift the oldest fault when the list is full.
- Every dispatcher harness-fault write goes through `pushHarnessError`
  (`runner/dispatcher.ts:872-878`), which calls `appendHarnessFault`; there are
  no direct `.push` sites on `session.harnessErrors` in `src/`.
- Faults flow into attempt manifests (`season/attempt.ts:577-579`) and
  provider/session results (`providers/session.ts:302-304`) as diagnostic
  evidence, as documented at `lat.md/error-model.md:39-43`.

Caveat (covered by F-06): the `message` field is normalized but **not** length
bounded, despite the "bounded message/stack" wording. The list is bounded; an
individual message is not.

## 5.3 Fallbacks are not converted to failures

- The 3 `recordFallbackWarning` producers return normal results and do not
  throw; none of them was changed to a hard failure.
- The dispatcher's only hard-failure conversion is for genuinely unregistered
  result codes (`:1337-1350`) and for classified harness exceptions
  (`:1319-1335`) — both are fault paths, not degradations.
- Provider retryability/status mapping in `classifyProviderError`
  (`providers/types.ts:129-211`) is preserved: `RATE_LIMIT`/`TIMEOUT` return
  `retryable: true`, auth/404/context-overflow return `false`, and
  `retryAfterMs` is carried through.

## 5.4 One interaction to watch when fixing F-01

Converting agent-input `RangeError`/`TypeError` throws into `ToolInputError` or
direct `VALIDATION_ERROR` results (the F-01 proposal) will *reduce* harness
fault counts. That is the intended correction, but it changes attempt
classification for those calls from `agent_failure / harness_error` to a scored
agent outcome. Operators should confirm this is acceptable before applying the
fix, because it is a deliberate improvement to scoring fidelity rather than a
pure refactor. No fallback-warning path is affected.

No code was changed; the F-01 note above is a proposal, not an edit.

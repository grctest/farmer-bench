# Step 2 — Decide the contract (await vs explicit return)

Spec §3.2: for each promise-valued expression, either await it and handle the
result, or return it explicitly when the caller owns completion; never suppress
with `void` unless the contract is intentional and documented.

## 2.1 Provider day — awaited at every seam

`runProviderDay` (`providers/session.ts:325-984`) is the central async path.
Read-only trace:

- Discovery: `await discoverObservationChars(...)` at `:336-345`; inside it,
  `await adapter.listModels?.()` at `:260-262`.
- Backoff: `await sleepAbortable(...)` at `:787-789`; the abortable sleep wraps a
  promise and resolves on either timer or abort (`:362-375`).
- Inference: `await withProviderTimeout(adapter.invoke({...}), {...})` at
  `:655-677` — awaited, result fields copied at `:678-684`.
- Tool work: `await invokeBatch(session, canonicalCalls)` at `:844` and
  `await invokeTool(session, 'end_phase')` / `'end_day'` at `:959` and `:976`.
- Telemetry hooks are called synchronously but are typed `void` and individually
  `try/caught` into bounded evidence (`:630-642`, `:685-717`,
  `flushTurns` at `:387-404`, `recordTurn` at `:405-446`, `notify` at
  `:447-456`).

No promise is dropped; evidence hooks are intentionally best-effort and never
reclassify a provider outcome (`:444`, `:454`, `:697`, `:715`).

## 2.2 Explicitly returned promises (caller owns completion)

- `withFallbackWarnings(warnings, () => executeAttemptInner(...))` returns the
  inner promise so `AsyncLocalStorage` spans the whole attempt
  (`core/fallback-warnings.ts:16-21`; `season/attempt.ts:404-415`).
- CLI routing uses `return <promise>` throughout (`cli.ts:87,95,103,112,125,
  150,156,164,172,180,188,191,195,199,203,211,216`); the `await` at `:194,198,
  202,216` is for dynamic import / decision handling, not for fire-and-forget.
- `validity/performance.ts:184` returns `runProviderDay(...)` from an async
  helper; `cli/with-single-run.ts:58` returns `await fn(store, runId)`.
- `season/orchestration.ts:395-397` returns nothing (`Promise<void>` workers)
  but **awaits** all workers via `Promise.all`; `worker()` releases its
  semaphore token in `finally` (`:366-368`).

## 2.3 Synchronous-by-contract persistence (do not "fix" by adding await)

`openRunStore` and all store writes are synchronous SQLite operations
(`persistence/run-store.ts:193-227` interface, `:613-708` implementations).
`writeSnapshot`, `appendDayLog`, `recordProviderTurn(s)` intentionally return
`void`. Adding `await` would be a no-op and would risk breaking transaction
ordering. `lat.md/persistence-formats.md:41` and `lat.md/persistence.md:11`
confirm the transactional contract.

## 2.4 Remaining contract ambiguities

1. **Double timeout ownership (Medium).** `transport.ts:9-11` states "the
   session-level wrapper is the scored-inference deadline; adapter-level
   wrappers cover direct (non-session) calls. Consolidation is deferred pending
   operator sign-off." Yet every scored inference still installs **two**
   wrappers: adapters at `providers/openrouter.ts:127-132,182-186` and
   `providers/ollama.ts:107-112,153-157,186-190`, plus the session at
   `providers/session.ts:652-677`. Each registers a timer and an abort listener
   (`transport.ts:73-99`) and clears both in `finally` (`:100-103`). The retry
   outcome currently depends on which wrapper settles first — both settle with
   a `TIMEOUT`, and the outer rejects synchronously after its `onTimeout`, so
   today's retry decision is stable, but the invariant is undocumented and
   fragile. Proposed fix in A-02.
2. **`ProviderTelemetryStore` hooks are typed `void` (Low/latent).** The
   interface (`providers/session.ts:134-150`) declares
   `beginInferenceRequest`, `finishInferenceRequest`, `recordProviderTurn(s)`
   as returning `void`, and the session calls them inside synchronous
   `try/catch` blocks (`:393,396,632,687,705`). Today's only implementation is
   the synchronous SQLite store (`persistence/run-store.ts:617-708`), so nothing
   floats. But an async implementation supplied through `options.telemetry`
   would return a promise that is neither awaited nor caught, and the gate
   would not flag it because the declared type is `void`. Proposed contract fix
   in A-06.

## 2.5 Ordering note

Awaiting choices preserve commit order: `season/attempt.ts:686-722` writes
snapshot → finish/fail run → run manifest → archive manifest → close, all
sequentially; see [step-4-preserve-ordering.md](step-4-preserve-ordering.md).

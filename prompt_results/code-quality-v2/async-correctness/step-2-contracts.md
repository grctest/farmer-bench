# Step 2 — Decide the contract

For each promise-valued expression, either await and handle it or return it explicitly.

## Source-verified provider-day contract

`src/farmbench/providers/session.ts#runProviderDay` awaits every I/O seam:

- `:261` `await adapter.listModels?.()` — context sizing fallback.
- `:338` `await discoverObservationChars(...)`.
- `:655` `await withProviderTimeout(adapter.invoke({...}), …)` — every model attempt; `:646-649` composes operator and attempt `AbortSignal`s with `AbortSignal.any`.
- `:775-789` retry decision: only `classified.retryable && !isAborted(options.signal) && providerAttempt < maxProviderRetries`, then `await sleepAbortable(max(backoffMs, classified.retryAfterMs ?? 0))`.
- `:844` `await invokeBatch(session, canonicalCalls)`, `:959` `await invokeTool(session, 'end_phase')`, `:976` `await invokeTool(session, 'end_day')`.

The function returns a `ProviderDayResult` to the caller (`lat.md/providers.md:41-47`); no fire-and-forget path was found.

## Source-verified persistence/archive contract

- `src/farmbench/persistence/archive.ts#writeRunArchiveManifest` (`:212-223`) awaits `buildRunArchive` then `writeFileAtomic` in sequence, so the manifest exists only after the tree hash is computed.
- `run-store.ts` is synchronous SQLite (0 `async`/`await` occurrences); atomicity is transactional rather than promise-ordered (`lat.md/persistence-formats.md:11-19`).
- `src/farmbench/season/orchestration.ts:395-397` `await Promise.all(Array.from({length: effectiveParallel}, async () => worker()))` — completion is explicit; each worker releases its semaphore in `finally` (`:366-368`), and non-terminal attempts are marked `interrupted` afterwards (`:398-407`).

## Verdict

No await/return decision needs changing. The two `void` calls in step 1 are not promise contracts and should not be converted to awaits.

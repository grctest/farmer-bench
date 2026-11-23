# Step 2 — Decide the contract (await, return, or documented `void`)

For every promise-valued expression, decide whether the call site or its caller
owns completion. This audit found no floating promises (step 1), so this step
classifies the **async seams** and verifies that each one either awaits or
explicitly returns its promise. No code was changed.

## 2.1 Awaited at the call site (call site owns completion)

| Seam | Evidence | Contract |
|---|---|---|
| Provider day | `providers/session.ts:313-317` `runProviderDay` is `async`; `await discoverObservationChars` (`:324-333`), `await withProviderTimeout(adapter.invoke(...))` (`:632-654`), `await invokeBatch(session, canonicalCalls)` (`:821`), `await invokeTool(session, 'end_phase')` (`:936`), `await invokeTool(session, 'end_day')` (`:953`) | The day must be fully complete (transcript + tool effects) before the result object is returned. All tool batches are awaited before `notify('completed')` at `:871-880`. |
| Retry backoff | `providers/session.ts:346-359` `sleepAbortable`; `await sleepAbortable(...)` at `:764-766` | Abort resolves the timer early; the `finally` in `withProviderTimeout` (`transport.ts:96-99`) clears timers and listeners. |
| Transport race | `providers/transport.ts:48-99` `withProviderTimeout` — `return await Promise.race([...])` at `:71-95` | Timeout/abort reject with typed `ProviderError`; no timer lives past the race. |
| Season workers | `season/orchestration.ts:321-394` `worker()`; `await Promise.all(Array.from({length: effectiveParallel}, async () => worker()))` at `:395-397` | Scheduler waits for every attempt before sorting and building manifests. |
| Progress journal | `season/orchestration.ts:254-294` `recordProgress` is `async` and every call is awaited (`:335`, `:355`, `:373`, `:400`). | Journal writes are ordered per attempt; failures are captured as `progressErrors` rather than floated. |
| Attempt lifecycle | `season/attempt.ts:358-709` — `await createManagedRun` (`:407`), `await discoverObservationChars` (`:435`), `await runProviderDay` (`:484`), `await failManagedRun`/`finishManagedRun` (`:627/:638`), `await writeRunManifest` (`:646`), `await writeRunArchiveManifest` (`:652`), `await opened.close()` (`:656`) | A run is scored, manifested, archived, then unlocked — strictly sequential. |
| Archive chain | `persistence/archive.ts:130-216` — `await buildRunArchive` then `await writeFileAtomic` in `writeRunArchiveManifest`; `for await (const chunk of stream)` in `hashFile` (`:77-79`) | Manifest bytes are written only after the root hash is computed. |
| Atomic writes / locks | `persistence/atomic-write.ts:14-86`; `persistence/run-directory.ts:176-199` `acquireRunLock` and `:151-164` `reclaimStaleLock` | `open`→`writeFile`→`sync`→`rename`/`link`, all awaited; temp files and locks cleaned in `catch`/`finally`. |
| CLI entry | `cli.ts:218-219` `process.exitCode = await runCli(process.argv.slice(2));` | Top-level await assigns the real exit status; no fire-and-forget startup. |

## 2.2 Explicitly returned (caller owns completion)

- `season/attempt.ts:344-354` `executeAttempt` returns
  `withFallbackWarnings(warnings, () => executeAttemptInner(...))` **directly**.
  `withFallbackWarnings<T>(..., fn: () => T): T` (`core/fallback-warnings.ts:16-21`)
  delegates to `AsyncLocalStorage.run`, so the promise is returned, not awaited,
  and the warning sink stays bound to the attempt's async context. This is the
  correct "caller owns completion" form: `executeAttempt` has no `finally` work
  of its own.
- `season/orchestration.ts:223-234` `acquireProvider` returns
  `semaphore.acquire()` (a `Promise<(() => void) | null>`); the caller awaits it
  and invokes the release token in a `finally` (`:331-368`).
- `runner/semaphore.ts:60-81` `acquire()` returns a pending promise for queued
  waiters; `wakeNext()` resolves it with an idempotent release token
  (`:83-101`). No timer-based promise is left unresolved.

## 2.3 Synchronous seams deliberately not promises

`persistence/run-store.ts#openRunStore` (`:261-284`) and the SQLite writes it
returns (`:315-795`) are **synchronous** (`bun:sqlite`); ordering and atomicity
come from `db.transaction(...)` (e.g. `createRun` `:318-337`,
`commitPhaseImpl` `:1128-1157`). `runner/session-commit.ts#commitSessionPhase`
(`:61-94`) is likewise synchronous. These need no `await`, and adding one would
not improve determinism.

## 2.4 Documented `void` (intentional, non-promise)

The only `void` uses near hashing code are `void _ignored` /
`void _ignoredSeal` at `season/manifests.ts:40,134`. They consume destructured
fields deliberately excluded from `attemptContentHash` and the bundle seal;
the adjacent doc comments (`:29-33`, `:127-129`) explain the exclusion. These
are **not** promise suppressions and satisfy the spec's "intentional and
documented" exception.

## 2.5 Verdict

No contract change is required for floating promises or `void` suppression.
The two proposals in this area are hardening only: **F-04** (extend the gate to
non-statement async callbacks) and, adjacent to it, the double-timeout
ownership question in **F-02**. Both are text-only proposals in
[findings-and-fixes.md](findings-and-fixes.md).

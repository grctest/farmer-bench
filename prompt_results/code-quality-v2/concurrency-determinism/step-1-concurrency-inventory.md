# Step 1 — Concurrency inventory

**Source-verified** map of locks, queues and commit boundaries.

## Provider semaphore

`src/farmbench/runner/semaphore.ts#ProviderSemaphore`:

- `constructor(limit, { signal })` requires a positive safe-integer limit; registers a one-shot abort listener and handles an already-aborted signal (lines 26-42).
- `acquire()` grants immediately while `activeCount < limit`; otherwise queues a resolver and registers an abort listener that splices the waiter out and resolves `null` (lines 60-81).
- `wakeNext()` shifts the oldest waiter FIFO and increments `activeCount` before granting (lines 83-90). `releaseToken()` is one-shot and idempotent (lines 92-101).
- `abortWaiters()` sets `aborted`, splices all waiters and resolves each `null` (lines 103-110).
- `active`/`waiting` getters expose telemetry.

**Caller**: `src/farmbench/season/orchestration.ts:222-228` creates one semaphore per provider with `perProviderLimit` and the operator signal. No shared mutable session state is passed through the semaphore itself — it guards provider call admission only.

## Commit boundary

`src/farmbench/runner/session-commit.ts#commitSessionPhase` (lines 84-117) is the only writer of `persistedTranscriptLength` and `lastCommitted`; it is called from `runner/phase-advance.ts:147` and `:185` at phase/reflection resolution. `snapshotSessionGrid` (lines 28-43) captures every `gridWorld.store` entry; `sessionSpatialTelemetry` adds a checksum and cache stats.

## Snapshot boundary

`src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` captures run identity, round counters, reflection counters, failure counts, locked calls, idempotency envelopes, transcript length, deep-cloned grid store and store checkpoint (lines 11-35, 67-90); `restoreSessionMutable` (lines 102-147) restores them and clears `gridWorld.rollupCache.entries`. This matches `lat.md/runner-internals.md#Session snapshots and perturbation`.

## Shared-state escape (finding)

`src/farmbench/runner/dispatcher.ts#createSession` (lines 374-385) writes `run.state.extendedSystems.marketRhythm` **in place** on the caller's `FarmRun`. The semaphore does not cover session construction, so two sessions created from the same run share and mutate the same state object. Runtime probe confirms `canonicalHash(state)` changes across `createSession`: `createSession mutates run.state: true`.

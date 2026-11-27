# Findings and fixes — concurrent rollback snapshot

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain. No runtime probe was run (bun unavailable); see [README.md](README.md).

## F1 — High: one session's rollback deletes another session's durable commits

**File/symbol:** `src/farmbench/persistence/run-store.ts#truncateRunAfterImpl:1035-1082` deletes `day_log`, `state_snapshot`, `grid_snapshot`, `memory_snapshot`, `tasks` and `transcript_entry` rows with `id > checkpoint` for the **run id only** — there is no session/attempt column and no compare-and-swap token (`:1042-1069`). It also resets `posting_watermark`/`event_watermark` to 0 for the whole run (`:1060-1062`).

**Live-caller chain:** `runner/dispatcher.ts#invokeBatch:1635` snapshots with `snapshotSessionMutable`; on a failed call `:1655` calls `restoreSessionMutable`; `runner/session-snapshot.ts#restoreSessionMutable:151-159` calls `session.persistence.store.truncateRunAfter(runId, snapshot.checkpoint)` → `run-store.ts#truncateRunAfterImpl`. `snapshot.checkpoint` comes from `session.lastCommitted` (or a fresh `checkpointRun` that reads global `MAX(id)` at `run-store.ts:1001-1031`), so it cannot distinguish rows committed by another session after this session's snapshot.

**Impact:** under two contending provider sessions on one run, session A's mid-batch failure removes session B's already-committed day logs, snapshots and transcript tail. The pre-batch state equality is achieved by destroying the other session's durable progress — precisely the leak the lens forbids.

**Fix:** add a `session_id`/`attempt_id` column to the durable rows (or an optimistic `generation` token on `run_meta`), scope both `checkpointRun` and `truncateRunAfter` to it, and have `commitPhase` reject a commit whose checkpoint generation is stale (`CONCURRENT_COMMIT_CONFLICT`) instead of allowing a blind delete.

## F2 — High: earlier calls in a failed batch report `ok:true` after their state was rolled back

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeBatch:1644-1668` accumulates every `ToolEnvelope` in `results`, and on the first `!result.ok` calls `restoreSessionMutable(session, snapshot)` then `break` (`:1654-1667`). At `:1678-1695` each earlier envelope is still returned (with current-round metadata) because `preCached[index] === true` only bypasses caching, not the result. `session.idempotency.set` is skipped when `results.every(ok)` is false (`:1692`), but the `ok:true` data was already delivered to the caller.

**Impact:** an agent sees a successful `record_ancillary_income`/`buy_machine` in a batch whose state was undone; on retry it double-books or trusts phantom cash. This is a silent success that must be reported as a finding.

**Fix:** when a batch fails, replace all envelopes up to the failing index with a single `BATCH_ROLLED_BACK` envelope (or mark each earlier envelope `ok:false, code:'ROLLED_BACK'`), and include the restored `stateHash` so the agent can see the rollback. Keep `idempotency` caching disabled as today.

## F3 — Medium: `harnessErrors` is a mutable seam that rollback never restores

**File/symbol:** `ToolSession.harnessErrors: HarnessFault[]` (`dispatcher.ts:289`) is appended by `appendHarnessFault(session.harnessErrors, harnessFaultFrom(error, at))` at `:911` and copied into the attempt manifest by `season/attempt.ts:642-644` and `providers/session.ts:314-316`. `SessionMutableSnapshot` (`session-snapshot.ts:11-35`) and `restoreSessionMutable` (`:102-160`) contain no `harnessErrors` field.

**Impact:** a handler fault raised inside a failed batch remains in published attempt evidence even though all of that batch's state was rolled back, contaminating failure classification with a fault for work that never committed.

**Fix:** add `harnessErrorsLength: number` to `SessionMutableSnapshot`, capture `session.harnessErrors.length` in `snapshotSessionMutable`, and set `session.harnessErrors.length = snapshot.harnessErrorsLength` in `restoreSessionMutable` alongside the transcript truncation.

## F4 — Medium: the agent cannot see batch or session-limit state before contending

**File/symbol:** `runner/limits.ts:9-34` publishes the caps; `runner/semaphore.ts#ProviderSemaphore.active/waiting:44-52` exposes contention; `runner/dispatcher.ts#invokeBatch:1606-1634` enforces `BATCH_TOO_LARGE` and `PHASE_ADVANCEMENT_NOT_FINAL`. `engine/observe.ts#buildObservation` surfaces `rounds.used/left/max` via `observationCacheKey` but no batch-rollback, semaphore, transcript-tail or parallel-run information.

**Fix:** add a compact `session` view to `buildObservation` with `batchLimit`, `rounds`, `transcriptTailLimit`, `parallelRunsCap`, and `rollbackPolicy: 'all-or-nothing'`, so an agent can size batches and avoid contending calls.

## F5 — Low: `assertStateInvariants` is not re-run at the rollback boundary

**File/symbol:** `runner/session-snapshot.ts#restoreSessionMutable:102-160` restores run, counters, grid, cache and store without calling the invariant hub. `assertStateInvariants` is invoked at `engine/tick.ts:103`, `engine/effects.ts:115`, `engine/facade.ts:185,245,307` and `persistence/snapshot-storage.ts:344`, i.e. on the next tick or read, not immediately after restore.

**Impact:** a corrupt state produced by the failed batch can remain in memory until the next tick, and the rollback itself is not proven clean at its own boundary.

**Fix:** call `assertStateInvariants(session.run.state)` at the end of `restoreSessionMutable` (after grid/store truncation) so a failed restore fails closed at the batch boundary, not a tick later.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | `truncateRunAfter` is run-scoped, not session-scoped: A's rollback deletes B's commits |
| F2 | High | Failed batch returns `ok:true` envelopes for calls whose state was rolled back |
| F3 | Medium | `harnessErrors` survives restore and leaks into the attempt manifest |
| F4 | Medium | No agent-visible disclosure of batch limits, semaphore contention, or rollback policy |
| F5 | Low | Invariant hub not re-run at the rollback boundary |

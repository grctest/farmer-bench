# Findings and fixes — concurrent rollback snapshot

Re-audited against current `src/` on 2026-11-28. Every finding cites a current file/symbol pair with a live-caller chain. **[source-verified]** unless labeled **[committed-artifact]**. No runtime probe was possible (no `bun`).

## F1 — High: one session's rollback deletes another session's durable commits

`src/farmbench/persistence/run-store.ts#truncateRunAfterImpl:1035-1082` deletes `day_log`, `memory_snapshot`, `tasks`, `grid_snapshot`, `state_snapshot` and `transcript_entry` rows with `id > checkpoint` for the **run id only** (`:1042-1056`); there is no session/attempt column or compare-and-swap token. It also resets `posting_watermark`/`event_watermark` to 0 for the whole run (`:1060-1062`).

**Live-caller chain:** `runner/dispatcher.ts#invokeBatch:1635` snapshots with `snapshotSessionMutable`; on failure `:1655` calls `runner/session-snapshot.ts#restoreSessionMutable:151-159` → `session.persistence.store.truncateRunAfter(runId, snapshot.checkpoint)` → `run-store.ts:1035`. The checkpoint comes from `session.lastCommitted` or `persistence/store.checkpointRun(runId)` (`:93-98`), a global `MAX(id)` per run, so it cannot distinguish rows committed by another session after this session's snapshot.

**Impact:** under two contending provider sessions on one run, session A's mid-batch failure removes session B's committed day logs, snapshots and transcript tail. Pre-batch equality is achieved by destroying the other session's progress — the exact leak the lens forbids.

**Fix:** add a `session_id`/`attempt_id` column to the durable rows (or a `generation` token on `run_meta`), scope both `checkpointRun` and `truncateRunAfter` to it, and have `commitSessionPhase` reject a commit whose checkpoint generation is stale with `CONCURRENT_COMMIT_CONFLICT` instead of allowing a blind delete.

## F3 — Medium: `harnessErrors` is a mutable seam rollback never restores

`ToolSession.harnessErrors: HarnessFault[]` (`runner/dispatcher.ts:291`, initialized `:443`) is appended at `:914` and copied into the attempt manifest (`season/attempt.ts:641-643`, `providers/session.ts:314-316`). `SessionMutableSnapshot` (`session-snapshot.ts:11-35`) and `restoreSessionMutable` (`:102-160`) contain no `harnessErrors` field.

**Impact:** a handler fault raised inside a failed batch remains in published attempt evidence even though that batch's state was rolled back, contaminating failure classification.

**Fix:** add `harnessErrorsLength: number` to `SessionMutableSnapshot`, capture `session.harnessErrors.length` in `snapshotSessionMutable`, and set `session.harnessErrors.length = snapshot.harnessErrorsLength` in `restoreSessionMutable` alongside the transcript truncation.

## F4 — Medium: agent cannot see batch/session limits before contending

`runner/limits.ts:9-34` publishes caps; `runner/semaphore.ts#ProviderSemaphore.active/waiting:44-52` exposes contention; `runner/dispatcher.ts#invokeBatch:1620-1634` enforces `BATCH_TOO_LARGE`/`PHASE_ADVANCEMENT_NOT_FINAL`. `engine/observe.ts#buildObservation` surfaces `rounds` (`:2546`) but no batch-rollback, semaphore, transcript-tail or parallel-run information.

**Fix:** add a compact `session` view to `buildObservation` with `batchLimit`, `rounds`, `transcriptTailLimit`, `parallelRunsCap` and `rollbackPolicy: 'all-or-nothing'`, so an agent can size batches and avoid contending calls.

## F5 — Low: `assertStateInvariants` is not re-run at the rollback boundary

`runner/session-snapshot.ts#restoreSessionMutable:102-160` restores run, counters, grid, cache and store without calling the invariant hub. `assertStateInvariants` is invoked at `engine/tick.ts:103`, `engine/effects.ts:115`, `engine/facade.ts:185,245,307` and `persistence/snapshot-storage.ts:344` — i.e. on the next tick or read, not immediately after restore.

**Impact:** a corrupt state from the failed batch can remain in memory until the next tick; the rollback is not proven clean at its own boundary.

**Fix:** call `assertStateInvariants(session.run.state)` at the end of `restoreSessionMutable` (after grid/store truncation) so a failed restore fails closed at the batch boundary.

## Now fixed (removed from open findings)

- **Failed batch returned `ok:true` envelopes for calls whose state was rolled back** — `dispatcher.ts:1718-1736` now marks earlier envelopes `ok:false`, `status:'rejected'`, `code:'VALIDATION_ERROR'`, `data.reason:'ROLLED_BACK'`, `rolledBack:true`, `failedIndex`, and replaces `stateHash`/`navCents` with the restored snapshot values. **[committed-artifact d65e9624, 2026-11-28 00:33]**

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | `truncateRunAfter` is run-scoped: A's rollback deletes B's durable commits |
| F3 | Medium | `harnessErrors` survives restore and leaks into attempt manifest |
| F4 | Medium | No agent-visible batch limit, semaphore contention or rollback policy |
| F5 | Low | Invariant hub not re-run at the rollback boundary |

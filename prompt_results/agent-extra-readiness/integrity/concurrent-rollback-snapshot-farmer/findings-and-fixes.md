# Findings and fixes

Severity-ranked findings for the concurrent-rollback snapshot farmer audit, derived from the
current tree and the fixed-seed probe (`probes/probe-rollback.seed1.out`) on 2026-12-29.

## F1 — Critical — Transactional batch rollback is never invoked in production

- **Where:** `src/farmbench/runner/dispatcher.ts#invokeBatch` (line 1806; snapshot taken at 1849)
  and `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` (line 102).
- **Live-caller chain:** `providers/session.ts:1208` / `play.ts:225` / `human-baseline.ts:225` →
  `invokeBatch` → `invokeToolInternal`. `restoreSessionMutable` is called **only** from
  `tests/unit/zz-todo-v3-contracts.test.ts:255` and re-exported at `dispatcher.ts:108`
  (`rg -n restoreSessionMutable src scripts tests`).
- **Observed:** seed-1 mixed batch `[file_log_entry, no_such_tool_xyz]` returned
  `[true,false]`; the `file_log_entry` state mutation survived (`logEntrySurvivedBatch:true`),
  `stateChanged:true`, and no failure envelope carried `rolledBack`. `ToolFailureData.rolledBack`
  and `failedIndex` (`dispatcher.ts:372-373`) are declared but never assigned.
  `tests/unit/runner/invoke-batch-independence.test.ts` asserts the independent-batch behaviour.
- **Impact:** the prompt's contract ("a failing transactional batch under two contending provider
  sessions must restore every mutable seam exactly") does not hold for live dispatch. Agents
  receive no warning that a sibling failure leaves prior successes committed.
- **Fix:** choose one contract.
  - Option A (transactional): in `invokeBatch`, after the call loop, if any result has
    `!result.ok`, call `restoreSessionMutable(session, snapshot)` and return envelopes with
    `rolledBack: true` and `failedIndex`. Update `invoke-batch-independence.test.ts` and
    `lat.md/runner-internals.md#Session snapshots and perturbation` consistently.
  - Option B (independent, current behavior): remove the "transactional batch" wording from the
    doc/changelog, delete the dead `rolledBack`/`failedIndex` fields or document them as unused,
    and state the independent-batch policy in `sessionOperatorTelemetry`.

## F2 — High — Restore re-aliases the snapshot's grid, breaking repeat restores

- **Where:** `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` (grid loop) and
  `src/farmbench/runner/session-snapshot.ts#cloneGridEntry`.
- **Observed:** after a first restore, `session.gridWorld.store.get(key) ===
  snapshot.gridStore.get(key)` (`restoredStoreAliasesSnapshot:true`,
  `liveEntryAliasesSnapshotEntry:true`). Mutating the live entry mutates the snapshot
  (`mutatedSnapshotAfterLiveChange:true`). A later `end_phase` followed by restoring the same
  snapshot left the grid at the advanced raster (`gridChecksumRestored:false`).
- **Impact:** a snapshot is single-use; any tick after a restore silently corrupts the rollback
  point, so a second failure cannot be rolled back.
- **Fix:** in `restoreSessionMutable`, re-clone each entry when inserting:
  `session.gridWorld.store.set(key, cloneGridEntry(value))` (export `cloneGridEntry`). Apply the
  same copy-on-restore rule to `roundsByPhase` (`new Map(...)`) and `idempotency`
  (`new Map(...)`).

## F3 — Medium — `callIdFingerprints` and `harnessErrors` are not captured

- **Where:** `src/farmbench/runner/session-snapshot.ts#SessionMutableSnapshot` (missing both);
  readers `src/farmbench/runner/dispatcher.ts:1054` (call-id conflict) and
  `src/farmbench/providers/session.ts:1378` (harness-error attempt failure).
- **Impact:** after a rollback, a call id used in the failed batch still produces
  `CALL_ID_CONFLICT` when reused with different arguments, and a handler fault thrown during the
  failed batch still marks the attempt as `harness_error`.
- **Fix:** add `callIdFingerprints: new Map(session.callIdFingerprints)` and
  `harnessErrors: session.harnessErrors.slice()` to the snapshot, restore both in
  `restoreSessionMutable`.

## F4 — Medium — Roll-up cache is only partially invalidated

- **Where:** `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable`
  (`session.gridWorld.rollupCache.entries.clear()`).
- **Observed:** entries drop 2 → 0 (`runtime-probed`), but `version`, `hits`, `misses`, `bumps`,
  `lastBumpReason` and `staleEntries` are untouched; the probe shows identical version 1 before
  and after. `rollupCacheStats` can report stale-generation entries derived from rolled-back
  rasters.
- **Fix:** snapshot the cache's mutable stats and `staleEntries`, or call
  `markRollupDirty(session.gridWorld.rollupCache, 'restore')` after clearing so the version moves
  past anything the failed batch computed, and clear `staleEntries`.

## F5 — Medium — Transcript restore is length-only and cannot recover trimmed entries

- **Where:** `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable`
  (`session.transcript.length = snapshot.transcriptLength`), interacting with
  `src/farmbench/runner/session-commit.ts#commitSessionPhase` and
  `src/farmbench/runner/limits.ts#MAX_TRANSCRIPT_ENTRIES` (5,000).
- **Impact:** if a batch commits a phase and `commitSessionPhase` splices the transcript down to
  5,000, a subsequent restore cannot recreate the dropped head; assigning `.length` to a larger
  value creates sparse slots. A pre-batch snapshot taken above the cap is not restorable exactly.
- **Fix:** capture `transcript: session.transcript.slice()` in the snapshot (bounded to
  `MAX_TRANSCRIPT_ENTRIES`) and restore its contents, or fail closed when
  `snapshot.transcriptLength > session.transcript.length` after a trim.

## F6 — Low — `restoreSessionMutable` mutates the snapshot for monotonic counters

- **Where:** `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` (failure counts and
  locked-calls merge writes into `snapshot.failureCounts` / `snapshot.lockedCalls`).
- **Impact:** the snapshot is no longer a pure pre-batch image; restoring it twice carries strikes
  from the intermediate state.
- **Fix:** merge into copies before assigning to the session, leaving the snapshot untouched.

## F7 — Low — `gridWorld.lastStats` is not snapshotted

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#GridWorld.lastStats`.
- **Impact:** per-field tick diagnostics can describe the discarded batch; diagnostics only.
- **Fix:** add `lastStats` to `SessionMutableSnapshot` and restore it, or document the exclusion.

## F8 — Low — Orientation does not disclose batch/rollback policy

- **Where:** `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry` and
  `src/farmbench/tools/tool-codes.ts#withObservationRounds`.
- **Observed:** `get_observation` exposes `rounds` and `phaseLocks` but no key matching
  `snapshot|rollback|batch` (`disclosesSnapshotSeams:false`).
- **Fix:** add a `batchPolicy` / `rollbackAvailable` disclosure (matching whichever contract is
  chosen in F1) so the agent knows whether a failing call discards its siblings.

## Verified without findings

- `src/farmbench/runner/semaphore.ts#ProviderSemaphore` — FIFO grant, idempotent release token,
  abort-safe queue removal (`runtime-probed`: order A then B with limit 1).
- `src/farmbench/runner/session-commit.ts#commitSessionPhase` — transcript slice and trim
  arithmetic agree; `persistedTranscriptLength` is adjusted by the same drop.
- `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` — run identity, rounds,
  reflection, idempotency, transcript length, deep-cloned grid store and checkpoint are captured;
  the deep clone itself is non-aliasing.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — restored seed-1 state passes
  the gate.


## Implementation status (2026-12-31)

All findings below were re-checked against the current tree, fixed at the root cause, and
verified with the fixed-seed probe and targeted tests. Fresh probe evidence:
`probes/probe-rollback.seed1.after.out` (the original `probe-rollback.seed1.out` is preserved
unchanged).

| Finding | Severity | Status | Files and symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | Critical | Implemented and verified | `src/farmbench/runner/dispatcher.ts#invokeBatch`, `#batchRollbackEnvelopes`, `#BatchRollbackDiagnostic`; `tests/unit/runner/invoke-batch-independence.test.ts` | Probe `afterBatch`: `ok:[false,false]`, `codes:["BATCH_ROLLED_BACK","UNKNOWN_TOOL"]`, `hasRolledBackField:true`, `logEntrySurvivedBatch:false`, `stateChanged:false`; `afterCommitRestore.durableAfterRestore` equals `durableBefore`. `bun test tests/unit/runner/invoke-batch-independence.test.ts` 14/14 pass; `tests/unit/runner/m6-batch-bait.test.ts` 2/2 pass. |
| F2 | High | Implemented and verified | `src/farmbench/runner/session-snapshot.ts#cloneGridEntry` (now exported), `#restoreSessionMutable` (re-clones each grid entry; copies `roundsByPhase`, `idempotency`, `callIdFingerprints`, `harnessErrors`, `transcript`) | Probe `afterRestore`: `restoredStoreAliasesSnapshot:false`, `restoredRoundsByPhaseAliasesSnapshot:false`, `restoredIdempotencyAliasesSnapshot:false`; `gridAliasing.liveEntryAliasesSnapshotEntry:false`, `mutatedSnapshotAfterLiveChange:false`, `secondRestore.gridChecksumMatchesBeforeMutation:true`. Test "restoring twice keeps the snapshot immutable and re-clones the grid". |
| F3 | Medium | Implemented and verified | `src/farmbench/runner/session-snapshot.ts#SessionMutableSnapshot` (`callIdFingerprints`, `harnessErrors`) and `#restoreSessionMutable` | Probe `afterBatch.callIdFingerprintsSize:0`, `afterRestore` clean. Tests "restoring twice..." (restores `harnessErrors` from snapshot) and "a rolled-back batch releases call ids consumed by the failed batch". |
| F4 | Medium | Implemented and verified | `src/farmbench/runner/session-snapshot.ts#SessionMutableSnapshot` and `#restoreSessionMutable` (snapshots `version`/`hits`/`misses`/`bumps`/`lastBumpReason`, clears entries and `staleEntries`, restores stats) | Probe `afterRestore`: `rollupEntriesAfterRestore:0`, `rollupVersionAfterRestore:1` equals `rollupVersionBeforeBatch:1`. Test "restore clears rollup cache and restores cache version and lastStats"; `tests/unit/cross-session-cache-isolation.test.ts` 6/6 pass. |
| F5 | Medium | Implemented and verified | `src/farmbench/runner/session-snapshot.ts#SessionMutableSnapshot` (`transcript: session.transcript.slice()`) and `#restoreSessionMutable` (replaces transcript entries, not just length) | Test "restore recovers dropped transcript entries, not just the length". Probe `transcriptLength` 3 → 3 across the batch/restore cycle. |
| F6 | Low | Implemented and verified | `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` (merges strikes into copies; snapshot maps never mutated) | Probe `afterRestore.failureCountsSurvivedRestore` retains the strike while `afterStrikeRestore.thirdCallLocked:true`; test "restore keeps strike counters monotonic without mutating the snapshot" asserts `snapshot.failureCounts.size === 0`. |
| F7 | Low | Implemented and verified | `src/farmbench/runner/session-snapshot.ts#SessionMutableSnapshot` and `#restoreSessionMutable` (`lastStats` captured and restored) | Test "restore clears rollup cache and restores cache version and lastStats"; probe `afterRestore` state hash matches pre-batch. |
| F8 | Low | Implemented and verified | `src/farmbench/runner/dispatcher.ts#SessionOperatorTelemetry` and `#sessionOperatorTelemetry` (`batchPolicy: 'transactional'`, `rollbackAvailable: true`); `src/farmbench/tools/tool-codes.ts#withObservationRounds` forwards both | Probe `orientation.disclosesSnapshotSeams:true`, `matchingObservationKeys` includes `batchPolicy` and `rollbackAvailable`. Test "observation discloses transactional batch policy before calls". |

Additional files touched: `lat.md/runner-internals.md` (session snapshot paragraph updated to
describe the newly captured/restored seams), `tests/unit/zz-todo-v3-contracts.test.ts` (stale
exact snapshot-key list updated for the new captured seams).

Intentional behavior changes:
- `get_observation` now carries `batchPolicy: 'transactional'` and `rollbackAvailable: true`
  so an agent can predict that a rejected batch discards accepted siblings.
- A rollback now also reverts transcript contents, call-id fingerprints, harness faults,
  `gridWorld.lastStats` and roll-up cache version/stats, keeps the captured snapshot immutable
  and re-clones grid entries so repeated restores work.
- `restoreSessionMutable` restores roll-up cache stats rather than only clearing entries.

Environment limits: a scoped `tsc --noEmit` over the touched files timed out after 180 s
(compiles the full dependency graph); out of scope for this run. All touched code paths are
covered by runtime tests and the fixed-seed probe.

# 02 — Snapshot

## Question

Does `snapshotSessionMutable` deep-clone the grid store while holding `run` by
reference, and what else does it capture?

## What the implementation does

`snapshotSessionMutable`
(`src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable`, line 67)
returns a `SessionMutableSnapshot` (`SessionMutableSnapshot`, line 11) with:

| Seam | Capture |
|---|---|
| `run` | `session.run` **by reference** (no state clone) |
| `baitSeen` | boolean |
| `roundsUsed`, `reflectionRoundsUsed` | numbers |
| `roundsByPhase` | shallow `new Map(...)` |
| `reflectionPhase`, `reflectionEligible`, `reflectionRequested`, `reflectionDay`, `reflectionYearIndex` | values |
| `reflectionTracker` | `{ nextRevision, lastPostingCount }` copy |
| `failureCounts` | shallow `new Map(...)` |
| `lockedCalls` | shallow `new Set(...)` |
| `idempotency` | shallow `new Map(...)` of `ToolEnvelope` |
| `transcriptLength`, `persistedTranscriptLength` | numbers (not a transcript copy) |
| `gridStore` | **deep clone** via `cloneGridStore` (line 55) |
| `lastReflectionResolved` | value |
| `toolNameCache` | reference |
| `checkpoint` | `session.lastCommitted ?? persistence.store.checkpointRun(runId)` or `null` |

`cloneGridStore` maps each `GridFieldEntry` through `cloneGridEntry` (lines
39–53), which `structuredClone`s `field` and `zoneIndexCache`, rebuilds
`DirtyChunks`, and copies `thermalUnweighted`/`thermalCount`. This is the only
deep clone, and it is the seam that must be cloned because grid-tick mutates
the raster in place.

## What it does not capture

- `callIdFingerprints` (`ToolSession`, dispatcher.ts line 297) — probe
  `probe-snapshot-restore.seed1.out` shows `cid-1` survives a restore and a
  later call with the same id but different arguments returns
  `VALIDATION_ERROR / CALL_ID_CONFLICT`.
- `harnessErrors` (`dispatcher.ts` line 301) — no copy or truncation.
- `gridWorld.lastStats` (diagnostics) and the module-global pending zone-commit
  delta maps (`pendingZoneCommitDeltasByWorld`, `grid-tick.ts` lines 421–423)
  that feed the next grid tick.
- `rollupCache` contents are not captured; `restoreSessionMutable` simply clears
  the cache, which is the right action but is a restore-side behavior, not a
  captured seam.

## By-reference `run` — what the probe shows

- `snapshot.run === session.run` is `true`
  (`probe-intra-batch-rollback.seed1.out`).
- Restoring a pre-batch snapshot after `start_work_order` returns work orders
  to `0` (`probe-snapshot-restore.seed1.out`, `workOrderStateRestored: true`),
  because `invokeToolCore` commits a replacement run
  (`session.run = { ...session.run, state: nextState }`) and handlers return new
  states (`lat.md/design-decisions.md#Immutable state`).
- So the by-reference capture is **not a live carry-over residue** on the
  current dispatcher path, but it is unguarded: any in-place state mutation
  would silently rewrite the snapshot. See Stage 07.

## Live caller

`snapshotSessionMutable` is called once: `invokeBatch`
(`src/farmbench/runner/dispatcher.ts` line 1849). That caller reads only
`snapshot.idempotency`, `snapshot.roundsUsed`, `snapshot.run` (clock) and
`snapshotPhaseFor(snapshot)`; it never passes the snapshot to
`restoreSessionMutable`.

## Status

- Evidence class: `source-verified` + `runtime-probed (dispatcher)`.
- Outcome: shallow capture except the properly deep-cloned grid store; it
  misses `callIdFingerprints`, `harnessErrors` and pending zone deltas, and the
  snapshot is never used to restore. See findings F1, F3, F4 in
  [findings-and-fixes.md](findings-and-fixes.md).


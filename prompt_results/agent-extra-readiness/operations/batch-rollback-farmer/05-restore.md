# 05 — Restore

## Question

Does `restoreSessionMutable` reset every captured watermark and
transcript/idempotency buffer?

## What the implementation does

`restoreSessionMutable`
(`src/farmbench/runner/session-snapshot.ts#restoreSessionMutable`, line 102)
restores the captured fields:

- `session.run = snapshot.run` (by reference — see Stage 07).
- Round and reflection counters: `roundsUsed`, `reflectionRoundsUsed`,
  `roundsByPhase`, the five reflection flags, `reflectionTracker` (with
  `nextRevision` monotonic via `Math.max`), `lastReflectionResolved`,
  `toolNameCache`.
- Failure accounting: `failureCounts` and `lockedCalls` are merged
  **monotonically** (documented and intentional so a failed batch cannot erase
  the strikes it just earned).
- Idempotency: `session.idempotency = snapshot.idempotency` and
  `session.transcript.length = snapshot.transcriptLength`;
  `persistedTranscriptLength = Math.min(...)`.
- Grid: clears `session.gridWorld.store`, re-inserts the cloned entries, and
  clears `gridWorld.rollupCache.entries`.
- Cache: `session.snapshotCache = null`.
- Durability: when `snapshot.checkpoint !== null` and persistence exists,
  `persistence.store.truncateRunAfter(runId, checkpoint)` and sets
  `session.lastCommitted = checkpoint`.

## What it does not reset

- `session.callIdFingerprints` — confirmed by
  `probes/probe-snapshot-restore.seed1.out`: `cid-1` is still present after
  restore and a subsequent `get_fields` with the same id returns
  `VALIDATION_ERROR / CALL_ID_CONFLICT`.
- `session.harnessErrors` — no truncation.
- `gridWorld.lastStats` and the module-global pending zone-commit delta maps
  (`pendingZoneCommitDeltasByWorld`) that are drained by a later grid tick.

## Live callers

**None in `src/`.** `restoreSessionMutable` is exported from
`session-snapshot.ts` and re-exported by the dispatcher barrel
(`src/farmbench/runner/dispatcher.ts` lines 106–111), but the only occurrence
outside its definition is the test
`tests/unit/zz-todo-v3-contracts.test.ts` (line 255). The dispatcher imports
only `snapshotSessionMutable` and `snapshotPhaseFor`.

This is exactly the "published helper with no caller" defect: the dispatcher
takes the snapshot at `invokeBatch` line 1849 but has no rollback path.

## Probe evidence

`probes/probe-snapshot-restore.seed1.out` proves the helper itself can restore
the captured seams when invoked directly:

- grid cell `999 → 98.53699493408203`, checksum back to `6764c273`;
- work orders `1 → 0` after `restoreSessionMutable`;
- `callIdFingerprints` remains `['cid-1']` after restore (uncaptured seam).

## Fix

1. Wire the helper into `invokeBatch` on the first failed envelope
   (`dispatcher.ts#invokeBatch`), or delete it from the barrel/public surface if
   the product genuinely has independent-call semantics.
2. Add `callIdFingerprints`, `harnessErrors` and a pending-zone-delta reset to
   `SessionMutableSnapshot` / `restoreSessionMutable` before wiring it.
3. Add a dispatcher-level regression test that submits an early mutation, a
   failing step and a later call on seed 1 and asserts the pre-batch state is
   restored and the later call was skipped.

## Status

- Evidence class: `source-verified` + `runtime-probed (dispatcher)`.
- Outcome: restore works for captured seams in isolation; **no live caller**;
  uncaptured seams remain. See findings F1, F3, F4 in
  [findings-and-fixes.md](findings-and-fixes.md).


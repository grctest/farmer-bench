# Findings and fixes — field delta codec

Verdict **READY-WITH-GAPS**: persistence uses the field-level `grid-chunk-delta-v1`, but the
persisted round-trip is untested and session resume ignores the deltas.

## F1 [Medium] The persisted codec round-trip has no committed test

- **Where:** `tests/unit/parallel-determinism.test.ts` exercises `computeDirtyChunks` and the `grid-delta-v1` record; persistence uses `encodeRecordFieldDelta` → `grid-chunk-delta-v1` (`grid-snapshots.ts:40-83`) and replay uses `decodeFieldDelta` (`grid-snapshots.ts:228-265`).
- **Why:** the wrapper/record layer that replay depends on is untested; the shared inner `encodeDelta` is tested, which is why the gap is easy to miss.
- **Fix:** add encode → `persistGridSnapshots` → `readLatestGridSnapshots` → `decodeFieldDelta` equality test.
- **Evidence:** source-verified + committed-artifact (test inventory).

## F2 [Medium] Session resume restores base rasters but not persisted deltas

- **Where:** `runner/dispatcher.ts:433` calls `restoreFieldGrid(record, seed, gridWorld)`; delta application exists only in `restoreGridSnapshotsForReplay` (`grid-snapshots.ts:228-265`, used by `cli/commands/replay.ts`).
- **Why:** the record kind is `grid-chunk-delta-v1`, but a resumed session ignores its deltas; correct only because the base rasters are complete.
- **Fix:** resume through the same helper, or stop persisting redundant deltas.
- **Evidence:** source-verified.

## F3 [Low] `computeDirtyChunks` is bench/test-only

- **Where:** `parallel/snapshot-delta.ts:14`; only `tests/unit/parallel-determinism.test.ts:91`.
- **Fix:** delete or reuse.
- **Evidence:** source-verified.

## F4 [Low] Replay is restore, not re-simulation

- **Where:** `cli/commands/replay.ts` reads committed snapshots.
- **Why:** final stateHash is the persisted one by construction.
- **Fix:** document, or add transcript re-simulation.
- **Evidence:** source-verified.

## F5 [Low] Newest-snapshot-only grid read

- **Where:** `persistence/grid-snapshots.ts#latestGridSnapshotId` (:117-127).
- **Why:** a later snapshot without grid rows hides earlier ones.
- **Fix:** query the newest snapshot that has grid rows.
- **Evidence:** source-verified.

## Verified working

- **source-verified** persistence writes the field-level `grid-chunk-delta-v1` record with sorted chunks and explicit `chunkLens` (`grid-snapshots.ts:40-83`; `grid-tick.ts:1950-2000`).
- **source-verified** `decodeFieldDelta` restores exact Float32 values into a copy of the base and rejects geometry mismatches (`grid-tick.ts:2060-2100`).
- **source-verified** records are canonical JSON with a verified sha256 (`grid-snapshots.ts:40-69,101-113`).
- **source-verified** the bench pool is separate from the persisted path (`scripts/bench/parallel-workers.ts`).

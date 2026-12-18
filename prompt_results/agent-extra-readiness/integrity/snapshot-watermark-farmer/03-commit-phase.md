# Stage 3 — Commit phase

Question: trace `commitSessionPhase`; does it advance the cursor exactly once per successful commit?

## The path

```
end_phase / end_day / round-limit closure
  → runner/phase-advance.ts#advanceSessionPhase        (commits the phase that just closed)
  → runner/session-commit.ts#commitSessionPhase
  → RunStore#commitPhase
  → run-store.ts#commitPhaseImpl   (one db.transaction)
       ├─ appendDayLogImpl          day_log row (deduped on exact payload)
       ├─ writeSnapshotImpl         only when takeSnapshot
       │    ├─ persistLedgerAndEvents   ledger/event rows + watermarks
       │    ├─ state_snapshot row    (deduped on run_id+tick+state_hash)
       │    ├─ persistTasksAndMemory
       │    └─ persistGridSnapshots  grid_snapshot rows
       ├─ appendTranscriptEntriesImpl   transcript slice since persistedTranscriptLength
       └─ pruneSnapshots
```

`commitSessionPhase` (`session-commit.ts`) slices `session.transcript` from `persistedTranscriptLength`, commits, merges the returned ids into `session.lastCommitted` with `Math.max` (`mergeCommittedCheckpoint`), sets `persistedTranscriptLength = transcript.length`, and trims the in-memory tail to `MAX_TRANSCRIPT_ENTRIES` while adjusting the persisted length by the same drop. `advanceSessionPhase` commits only when `endPhase` actually returned a new run, so a bankrupt/frozen clock does not append.

## Exactly-once properties that hold

1. **One transaction per commit.** Day log, snapshot, ledger/events, tasks/memory, grid rows, transcript and retention all commit or roll back together (`run-store.ts#commitPhaseImpl` is inside `db.transaction`).
2. **Snapshot dedupe.** `writeSnapshotImpl` reuses an existing `(run_id, tick, state_hash)` row, so a reflection retry or terminal re-write of identical state cannot duplicate a frame or its derived timeline id (pinned by `tests/unit/p0-canonical-persistence.test.ts`).
3. **Day-log dedupe.** `appendDayLogImpl` selects on `(run_id, day, phase, tick, payload_json)` before inserting, so an exact retry reuses the row id.
4. **Ledger/event idempotence.** Inserts are `ON CONFLICT (run_id, posting_id) DO NOTHING` with a payload-equality guard that throws if a committed row changes.
5. **Checkpoint monotonicity.** `lastCommitted` only moves forward (`Math.max` per field), and is recomputed from the store at session creation (`dispatcher.ts#createSession` → `checkpointRun`).

## Exactly-once properties that do not hold cleanly

- **The grid append is unbounded.** See F-01 below.
- **The snapshot dedupe trusts the stored hash column** without re-reading `state_json`; a row whose hash column still matches but whose payload was tampered is reused. The tamper is caught at read (`parseSnapshotRow`), not at commit.
- **Day-log dedupe is exact-payload only.** A crash-resume that re-runs a phase with a different round count or diagnostic writes a second day log for the same `(day, phase, tick)`; the v10 dedupe index is non-unique and does not prevent it. This is the same recovery seam as [F-05](../findings-and-fixes.md#f-05-medium).

## F-01 (High) — every nightly snapshot re-embeds the full raster

`persistGridSnapshots` (`persistence/grid-snapshots.ts`) stores `{ ...record, kind: 'grid-chunk-delta-v1', deltas }`. `record` comes from `spatial/grid-tick.ts#snapshotFieldGrid` → `spatial/io.ts#snapshotGrid`, which copies **every** layer into plain arrays (`layers[name] = Array.from(field.layers[name])`), plus tick weights, six running-day accumulators, `qDay`, dirty bits, and the two thermal arrays. The `deltas` are added on top; they do not replace the base.

The AI attempt path persists at every Night: `season/attempt.ts` opens the store with `snapshotMode: 'nightly'`, `snapshotRetention: 730`, and `commitPhaseImpl` takes a snapshot at every night phase. A season is 365 nights, so nothing is pruned.

Arithmetic from the constants (opening field `F-001` is 200 m × 809 m = 161,800 cells at 1 m; `GridTickSnapshot` carries 18 layers + 2 weight arrays + 6 running-day channels + `qDay` + dirty bits + 2 thermal arrays ≈ 30 arrays of 161,800 numbers):

| Serialization assumption | Per night | Per 365-night season |
|---|---|---|
| absolute floor, 2 chars/number | ≈ 9.7 MB | ≈ 3.5 GB |
| 8 chars/number | ≈ 39 MB | ≈ 14 GB |
| 16 chars/number | ≈ 78 MB | ≈ 28 GB |

`archive.ts#DEFAULT_ARCHIVE_LIMITS.maxTotalBytes` is 8 GiB, and `buildRunArchive` walks the whole run directory including `run.sqlite`. So for any realistic float serialization a full persisted season exceeds the archive cap and `writeRunArchiveManifest` throws `ArchiveLimitError` after the season has already been played. Even the floor is within a factor of ~2.5 of the cap before state snapshots, tasks, memory and WAL are counted. The estimate is derived, not measured, but the lower bound is robust.

The docs describe this wire format as "every layer's raster is encoded as dirty-chunk deltas" (`lat.md/persistence-formats.md#Grid snapshots`), which hides the full base raster that is actually stored each time.

Fix options (see findings doc): store the base raster once per field (tick 0 or first record) and bind later records to it by base id, or store rasters as compressed BLOBs instead of JSON number arrays, or compact grid history into the newest snapshot on prune.

## What works

The phase-commit transaction itself is correct: no partial commit is visible, the same phase cannot create two snapshot rows for the same state, and the transcript slice cursor advances exactly once per successful commit (including the trim adjustment). A 365-day season advances the snapshot/watermark pair once per Night and once more at the terminal write, with no duplicate row for identical state.

Evidence: source-verified (`runner/session-commit.ts`, `runner/phase-advance.ts`, `persistence/run-store.ts`, `persistence/snapshot-storage.ts`, `persistence/grid-snapshots.ts`, `engine/spatial/io.ts`, `engine/spatial/grid-tick.ts`, `season/attempt.ts`, `persistence/archive.ts`); committed-artifact (`lat.md/persistence-formats.md`); estimated (size table).

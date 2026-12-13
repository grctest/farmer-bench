# Stage 7 — Replay

Question: stop and replay a seeded season from the persisted record; do rasters and final stateHash match the uninterrupted run?

## What the source shows (no replay run)

Under `_rerun/RULES.md` this batch is source-only; no replay was executed. Runtime equality is **not re-probed**.

- The replay entry is `restoreGridSnapshotsForReplay` (`src/farmbench/persistence/grid-snapshots.ts:228-256`), called by `src/farmbench/cli/commands/replay.ts:344`. It restores each field with `restoreFieldGrid`, overlays each persisted delta with `decodeFieldDelta`, and asserts the overlaid `checksumV2`.
- **Session resume uses a different path:** `createSession` restores `options.gridSnapshots` with plain `restoreFieldGrid` and never applies the deltas (`src/farmbench/runner/dispatcher.ts:410-413`). It is correct only because the persisted record still contains the full base rasters.
- **The deltas cannot fail the replay:** `persistGridSnapshots` stores the full `record.layers` plus deltas derived from the same record and dirty bits (`persistence/grid-snapshots.ts:57-70`). Restoring the base already yields the final raster; the overlay rewrites identical values. A deliberately corrupted delta payload would be caught by its checksum, but a delta that encodes the wrong chunk set would not change the outcome.
- No final `stateHash` comparison exists in this path: the replay command reports grid checksums, while farm-state replay is a separate mechanism.

## Verdict

**Partial.** The persisted codec round-trips and is checksum-verified, but it is not load-bearing: resume ignores it and the stored base makes the overlay redundant. The "replay uses the codec" guarantee is only exercised by the CLI replay command, not by whether the record could be reconstructed from deltas alone.

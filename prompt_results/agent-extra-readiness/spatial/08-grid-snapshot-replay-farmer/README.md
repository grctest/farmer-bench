# Grid-snapshot-replay farmer audit

Lens: whether grid snapshots round-trip through a real SQLite commit and replay.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime **not re-probed** (no dispatcher probe authorized; `bun test` and
the lat CLI were not run).

## Overall verdict

**Partially functional.** Commit, persisted read, checksum validation and a seeded replay
resume that compares state hashes are all real. But the persisted record stores the full base
rasters *and* per-layer deltas, so the delta encoding adds bytes instead of saving them, and
the resume path never applies or validates those deltas.

## Technical result

- `commitSessionPhase` passes `snapshotSessionGrid(session)` into `commitPhase`
  (`runner/session-commit.ts:84-103`); `writeSnapshotImpl` writes the rows via
  `persistGridSnapshots` (`persistence/snapshot-storage.ts:103-105`).
- `readLatestGridSnapshots` binds to the newest `state_snapshot`, orders by `field_id`, and
  rejects a `record_hash` mismatch (`persistence/grid-snapshots.ts:86-114`).
- `replay --resume` restores the session, advances to the target tick, and compares the
  resumed state hash with the uninterrupted snapshot hash (`cli/commands/replay.ts:203-274`).
- `get_grid_status` exposes snapshot id, per-layer dirty chunk ids and live grid telemetry
  (`tools/registry/grid.ts`).

## Economic result

Replay fidelity protects a run's evidence, not its profit. A bad restore could silently
change harvest quality and therefore NAV, but the current base-raster restore plus state-hash
comparison catches that at the run level.

## Documents

- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-snapshot.md](stage-02-snapshot.md)
- [stage-03-in-memory-round-trip.md](stage-03-in-memory-round-trip.md)
- [stage-04-delta-encoding.md](stage-04-delta-encoding.md)
- [stage-05-sqlite-commit.md](stage-05-sqlite-commit.md)
- [stage-06-persisted-read.md](stage-06-persisted-read.md)
- [stage-07-replay.md](stage-07-replay.md)
- [stage-08-evidence-settlement.md](stage-08-evidence-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

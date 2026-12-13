# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see snapshot ids, checksums and a replay path before it acts?

## What the source shows

- `get_grid_status` returns `snapshotId` for the newest grid snapshot and, per field, `snapshotLayers` with `{ snapshotId, layer, deltaChecksum, dirtyChunkIds }` (`src/farmbench/tools/registry/grid.ts:195-235`, `src/farmbench/persistence/grid-snapshots.ts:131-160`).
- It also returns `liveGrid.checksum` (archive) and `liveGrid.liveChecksum` (`grid.ts:84-90`).
- The replay path is a CLI command (`src/farmbench/cli/commands/replay.ts:344`), not an agent tool: the agent cannot trigger a replay or compare a replayed checksum from inside the tool surface.
- `readLatestGridSnapshots` verifies each record's SHA-256 hash before returning it (`grid-snapshots.ts:131-160`), so the ids the agent sees are trustworthy.

## Verdict

**Partial.** Snapshot id, layer names, delta checksums and dirty chunk ids are visible; the replay itself is operator-only, so the agent can inspect a codec mismatch but cannot resolve it.

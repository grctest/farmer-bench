# Findings and fixes

Severity-ranked. Source-only evidence; runtime **not re-probed** per `_rerun/RULES.md`.

## Medium

### M1. No automated replay verdict: the resumed checksum is printed, not compared

- **Where:** `src/farmbench/cli/commands/replay.ts:330-365` prints `resumedChecksum` from `gridLiveChecksum(resumedSession.gridWorld)`; `restoreGridSnapshotsForReplay` (`src/farmbench/persistence/grid-snapshots.ts:228-269`) returns a checksum and verified per-field checksums, but no caller compares them against a recorded pre-stop value or computes a post-replay `stateHash` equality.
- **Effect:** a replay that diverges can still exit 0. The persisted replay guarantee is operator-observed, not enforced.
- **Fix:** record the live checksum (and stateHash) at stop time, compare it on resume, and fail the command on mismatch. Add a scripted test that stops mid-season, replays, and asserts equal final `stateHash`.

### M2. Missing grid rows are indistinguishable from an empty grid

- **Where:** `readLatestGridSnapshots` (`grid-snapshots.ts:86-124`) returns `[]` when the newest `state_snapshot` has no `grid_snapshot` rows; `persistGridSnapshots` writes nothing for an empty record list (`snapshot-storage.ts:103-105`).
- **Effect:** if grid rows were lost or a snapshot was written before any grid allocation, replay silently continues without grid instead of failing loudly.
- **Fix:** persist an explicit marker (or a count row) per snapshot, or have `readLatestGridSnapshots` consult older snapshots and warn when the newest has none while an older one does.

## Low

### L1. Base rasters are stored in full alongside dirty-chunk deltas

- **Where:** `persistGridSnapshots` stores `{ ...record, kind: 'grid-chunk-delta-v1', deltas }` (`grid-snapshots.ts:55-60`), where `record.layers` is the complete raster and `deltas` covers the dirty chunks.
- **Effect:** the dirty cells are stored twice; snapshot size is closer to full raster than to delta.
- **Fix:** null out the dirty-chunk slices of `record.layers` (or store only clean-chunk cells) before writing, since `restoreGridSnapshotsForReplay` overlays deltas anyway.

### L2. Replay is CLI-only, not agent-dispatchable

- **Where:** `src/farmbench/cli/commands/replay.ts`; `invokeTool` (`src/farmbench/runner/dispatcher.ts#invokeTool`) has no replay action. `get_grid_status` only reports snapshot metadata.
- **Effect:** an agent can inspect persisted grid state but cannot restore it within a session.
- **Fix:** if agents should recover from a bad world, expose a bounded restore action (or document replay as an operator-only recovery).

## Confirmed working (not findings)

- `commitSessionPhase` passes a grid-snapshot callback into `commitPhase`, which `snapshot-storage` persists to SQLite.
- `readLatestGridSnapshots` verifies each record's SHA-256 and orders by `field_id`.
- `restoreFieldGrid` rejects a tampered checksum; `decodeFieldDelta` validates chunk geometry.
- The replay path restores base rasters plus deltas into a fresh world and re-verifies checksumV2.

# Findings and fixes — grid snapshot replay

Verdict **READY-WITH-GAPS**: the SQLite commit and restore chain is wired end to end, but the
newest-snapshot read can lose grid rows, replay is CLI-only, and persisted replay is untested.

## F1 [Medium] `readLatestGridSnapshots` only looks at the newest state snapshot

- **Where:** `src/farmbench/persistence/grid-snapshots.ts#latestGridSnapshotId` (:117-127) takes the max `state_snapshot` id; `#readLatestGridSnapshots` (:86-114) then queries only that id. `persistGridSnapshots` is skipped when there are no records (`snapshot-storage.ts:103-105`).
- **Why:** a later snapshot committed with an empty grid world hides the earlier grid rows, so replay restores nothing.
- **Fix:** query the newest `snapshot_id` that actually has grid rows for the run (or fall back to the previous).
- **Evidence:** source-verified.

## F2 [Medium] No agent-facing replay/restore path

- **Where:** restoration lives in `cli/commands/replay.ts:214,355` and session creation (`runner/dispatcher.ts:433`); the grid tool only reports status (`tools/registry/grid.ts:174`).
- **Why:** an AI agent playing through tools cannot restore persisted rasters or verify replay; only an operator can.
- **Fix:** add a read-only snapshot inspection and, if intended, a guarded restore action.
- **Evidence:** source-verified.

## F3 [Low] Persisted record stores full rasters plus redundant deltas

- **Where:** `snapshotFieldGrid` stores every layer, and `encodeAllLayerDeltas`/`persistGridSnapshots` (`grid-snapshots.ts:40-83`) additionally store dirty-chunk deltas of the same layers.
- **Why:** doubles the payload and the restore overlays deltas onto the same base values.
- **Fix:** persist deltas with an allocation descriptor, or drop them.
- **Evidence:** source-verified.

## F4 [Low] In-memory integrity is FNV, not the sha256 record hash

- **Where:** `spatial/io.ts#restoreGrid` checksum vs `grid-snapshots.ts` sha256 `record_hash`.
- **Why:** a collision could forge an in-memory record; the strong hash is only on the SQLite read.
- **Fix:** verify the sha256 hash on restore too.
- **Evidence:** source-verified.

## F5 [Low] Replay is restore, not re-simulation

- **Where:** `cli/commands/replay.ts` reads committed snapshots (`readSnapshotStates`) and restores them.
- **Why:** the final stateHash is the persisted one; the replay does not prove that re-running the decisions reproduces it.
- **Fix:** document it, or add a transcript re-simulation mode.
- **Evidence:** source-verified.

## F6 [Low] No SQLite-backed replay test

- **Where:** no committed test runs `commitPhase` → `readLatestGridSnapshots` → `restoreGridSnapshotsForReplay` and compares checksums.
- **Fix:** add the round-trip test (and the empty-later-snapshot case).
- **Evidence:** committed-artifact (test inventory).

## Verified working

- **source-verified** `commitSessionPhase` passes live grid records into `commitPhase`, and `writeSnapshot` persists them (`session-commit.ts:95-120`; `run-store.ts:1286-1300`; `snapshot-storage.ts:104`).
- **source-verified** persisted records are canonical JSON with a verified sha256 (`grid-snapshots.ts:40-69,101-113`).
- **source-verified** replay restores rasters, applies deltas and verifies per-field checksums (`grid-snapshots.ts:228-265`).
- **source-verified** `restoreFieldGrid` rejects tampered/truncated records (`spatial/io.ts#restoreGrid`).

# Stage 7 — Replay

Question: replaying a seeded season from the persisted record, do restored rasters and final stateHash match the uninterrupted run?

## What works

- **source-verified** `persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay` (:228-265)
  creates a fresh world, restores each record via `restoreFieldGrid`, re-applies every persisted
  layer delta with `decodeFieldDelta`, verifies the layer checksums against the record, and
  returns the world, live checksum, restored field ids and delta stats.
- **source-verified** the replay CLI (`cli/commands/replay.ts:214,355`) uses it and also creates a
  resumed session with `{ gridSnapshots: readLatestGridSnapshots(...) }`; `createSession` restores
  each record into the session's grid world (`runner/dispatcher.ts:433`).
- **source-verified** state replay itself comes from the committed state snapshots (`readSnapshotStates`), so the final stateHash is the persisted state hash, not a re-simulation.

## Gaps

- Replay is not a re-simulation: it restores the last committed state and grid, so it proves persistence fidelity, not that re-running the same decisions reproduces the hash. The prompt's "replay from the persisted record" is satisfied in the restore sense only.
- The CLI replay path is operator-only (stage 1).

## Fix

- Document the replay semantics precisely (restore vs re-simulate), and if re-simulation is intended, replay the transcript through a fresh session and compare the final hash.

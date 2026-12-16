# Stage 7 — Replay

Question: replaying a seeded season from the persisted record, do rasters and final stateHash match the uninterrupted run?

## What works

- **source-verified** `restoreGridSnapshotsForReplay` (`grid-snapshots.ts:228-265`) restores base rasters, applies every layer delta, verifies checksums and returns delta stats; the replay CLI uses it and also creates a resumed session with the persisted records (`cli/commands/replay.ts:214,355`).
- **source-verified** the final stateHash is read from the committed state snapshot, and the grid checksum is compared against the restored world.

## Gaps

- The replay proves persistence fidelity, not re-simulation: the state is restored from the committed snapshot rather than replayed from the transcript, so "final stateHash matches" is trivially the persisted hash.
- Session resume ignores the deltas (stage 4).

## Fix

- Document the semantics; add a true transcript re-simulation mode if that is the intent.

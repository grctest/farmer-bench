# Verification

## What was verified

- Phase commit writes grid rows: `commitSessionPhase` → `commitPhase` → `writeSnapshotImpl` →
  `persistGridSnapshots`.
- `readLatestGridSnapshots` binds to the newest state snapshot, orders by `field_id`, and
  rejects a hash mismatch.
- `restoreFieldGrid` verifies checksums and restores dirty bits and thermal arrays.
- `replay --resume` advances a restored persisted session and compares the resumed state hash
  with the uninterrupted snapshot hash.
- `get_grid_status` exposes snapshot id, layer dirty chunks and live telemetry.

## What was not verified

- No SQLite commit/replay was executed: **runtime not re-probed**.
- Whether a 365-day replay of a real run yields `equal: true` was not measured.

## Queries used

- `rg "persistGridSnapshots|readLatestGridSnapshots|snapshotFieldGrid|restoreFieldGrid|encodeFieldDelta|commitSessionPhase" src/farmbench`
- `rg "restoreGridSnapshotsForReplay|assertRestoredGridChecksum|gridSnapshotDeltaStats|encodeRecordFieldDelta" src`
- `rg "encodeFieldDelta|decodeFieldDelta" src`

## Evidence summary

- source-verified: 4 findings + positive path facts
- committed-artifact: 0
- runtime-probed: 0
- historical: 0

## Fixed setup

seed 42, ruleset `realism_v1`, "standard diversified farm", 365 days.

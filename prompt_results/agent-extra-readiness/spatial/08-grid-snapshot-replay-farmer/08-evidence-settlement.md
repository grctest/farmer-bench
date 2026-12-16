# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that persisted replay holds, or was only the in-memory round-trip verified?

## What works

- **source-verified** the persisted artifact is real: each phase commit writes the grid rows with a sha256 record hash, and the replay CLI reads them back, restores rasters, and verifies per-field checksums.
- **source-verified** the chain has live callers at every hop (session-commit → run-store → snapshot-storage → grid-snapshots → replay CLI/grid tool), so the in-memory-only suspicion is not supported by the code.
- **committed-artifact** grid snapshot round-trip/tamper tests exist at the engine level.

## Gaps

- **Runtime confirmation is missing:** no committed test drives a persisted run through `commitPhase` and `restoreGridSnapshotsForReplay` and asserts checksum equality, so "persisted replay holds" is source-verified but not executed in the suite.
- The newest-snapshot-only read can silently lose grid rows (stage 6).
- The agent cannot trigger or observe a restore through tools (stage 1).

## Fix

- Add a SQLite-backed test: create a run, commit a phase with a non-empty grid, read the latest snapshots, restore, and assert the live checksum equals the original; plus a test where a later snapshot has no grid rows to prove the fallback.

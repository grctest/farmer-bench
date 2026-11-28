# Stage 8 — Evidence and settlement

A fixed-seed 365-day year must prove the persisted codec round-trips.

## What works

Phase commits persist grid records via `commitSessionPhase` (`runner/session-commit.ts:78`); every accepted session therefore exercises `encodeRecordFieldDelta`. `readLatestGridSnapshots` verifies the stored digest (`:96-108`), so a tampered delta record fails closed on read. `gridSnapshotStatus` exposes the stored layer/dirty-chunk ids to operators.

## What is broken or missing for an AI agent

No agent-facing tool reports whether replay preserved every cell; the checksum in `get_grid_status` is the field-level cached value, not a per-delta or live checksum. A lost chunk is silent at the tool surface.

## How to fix it

Project `gridLiveChecksum` and `deltaChecksum` into `get_grid_status` and add the end-to-end replay test in stage 7 so the evidence is both observable and permanent.

## Evidence

[source-verified] `session-commit.ts:78`; `grid-snapshots.ts:96-108,128-153`. [runtime-probed] harness hash verification + replay.

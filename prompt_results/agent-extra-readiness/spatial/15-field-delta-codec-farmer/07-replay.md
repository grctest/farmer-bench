# Stage 7 — Replay

Stop and replay a seeded season from the persisted record; rasters and final checksum must match.

## What works

`restoreGridSnapshotsForReplay` (`grid-snapshots.ts:163-187`) creates a fresh `createGridWorld()`, calls `restoreFieldGrid` for each record (which validates the base checksum), then overlays each delta with `decodeFieldDelta` using the restored raster as base (`:177-182`) and returns `gridLiveChecksum(world)`. `cli/commands/replay.ts:103-104` is the live caller.

## What is broken or missing for an AI agent

[runtime-probed] in-memory SQLite persist → read → replay produced `restored:["F-PROBE"]`, `cleanPreserved:true` (cell 64 = 77 before and after), `dirtyCellReplayed=91`, `checksum=e57658c8`. The stale "zero base" defect is fixed at `:178` (git blame `d65e9624`). A full 365-day stop/replay equivalence run was not executed (would require writing run stores outside the assigned folders).

## How to fix it

Add an end-to-end test that runs a seeded season, commits a mid-season phase, continues to day 365 in one run and in a replayed run, then compares `finalHash` and `gridLiveChecksum`.

## Evidence

[runtime-probed] harness replay block. [source-verified] caller chain above. [committed-artifact] `d65e9624` fix.

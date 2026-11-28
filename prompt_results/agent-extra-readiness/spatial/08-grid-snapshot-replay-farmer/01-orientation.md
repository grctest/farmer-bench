# Stage 1 — Orientation

Under `--seed 1` the agent does not see grid snapshot ids, checksums, or a replay path through the public tool surface; only internal status exists. `[SOURCE][RUNTIME]`

## What is exposed

- `get_grid_status` (`src/farmbench/tools/registry/grid.ts:78-183`) exposes `snapshotId` and per-layer `dirtyChunkIds` only when a store is attached; no checksum in its top-level payload. `[SOURCE]`
- `bun run farmbench replay` prints `gridStatus` and `gridReplay:{snapshotId, restoredFields, checksum}` (`cli/commands/replay.ts:103-122`), but it is a CLI report, not an agent tool; `src/farmbench/tools/registry.ts` has no snapshot/replay tool. `[SOURCE]`
- `sessionOperatorTelemetry` computes a live spatial checksum (`dispatcher.ts:543-574`) but it is operator/season-only, not in the agent's `get_observation` payload. `[SOURCE]`

## Probe [RUNTIME]

`get_grid_status` on a seeded realism run returned `dataKeys: ['grids','total','nextCursor','snapshotId']` — no checksum field.

## Verdict

PARTIAL (F2/F4) — snapshot metadata exists internally but not through the agent's briefing.

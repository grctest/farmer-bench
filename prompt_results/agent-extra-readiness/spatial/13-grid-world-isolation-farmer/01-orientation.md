# Stage 1 — Orientation

Under `--seed 1` the agent cannot see which world/cache its session owns; that information is operator telemetry only. `[SOURCE][RUNTIME]`

## What is exposed

- `bun run farmbench smoke --seed 1` [RUNTIME] → 4 phases, `stateHash e4f7b0d0…`; no world/cache fields.
- `get_grid_status` (`tools/registry/grid.ts:78-183`) has a conditional `liveGrid.checksum` but no `worldScope`, cache version or bumps. `[SOURCE]`
- `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry:543-574` computes all of it, but `tools/tool-codes.ts#withObservationRounds:114-128` adds only `rounds` to `get_observation`. `[SOURCE]`

## Verdict

MEDIUM finding F1 — add `{seed, worldScope, liveChecksum, rollupCache:{version,bumps,lastBumpReason}}` to the agent payload.

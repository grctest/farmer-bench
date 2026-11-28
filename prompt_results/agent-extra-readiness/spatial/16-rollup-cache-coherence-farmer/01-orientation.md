# Stage 1 — Orientation

Under `--seed 1` the agent should see zone means, cache version and field quality before acting.

## What works

`get_grid_status` (`tools/registry/grid.ts:78-184`) returns `zoneMoistureMm` computed through the cached entry point `cachedZoneMean` (`:60-66`) and a field checksum (`:69-73`). Operator telemetry exposes `rollupCache` stats and `spatial.checksum` through `sessionSpatialTelemetry` (`runner/session-commit.ts:49-58`) → `sessionOperatorTelemetry` (`runner/dispatcher.ts:538-572`).

## What is broken or missing for an AI agent

`get_field_status` (`tools/registry/observability.ts:438-…`) reports scalar `field.soil.*` only: no zone means, cache version/bumps or grid `qDay`. The tool named in the prompt (`get_field_status`) cannot warm or display the memo.

## How to fix it

Add `rollupCache: {version,bumps,lastBumpReason}` and `gridQuality: {qDay,qDayByZone}` to `get_field_status` rows, sourced from `session.gridWorld.rollupCache` and `state.gridQuality`.

## Evidence

[source-verified] `grid.ts:39-75`; `observability.ts:510-535`; `session-commit.ts:49-58`; `dispatcher.ts:532-572`. [runtime-probed] `bun run farmbench smoke --seed 1` completed; cache harness init stats version 0, entries 0.

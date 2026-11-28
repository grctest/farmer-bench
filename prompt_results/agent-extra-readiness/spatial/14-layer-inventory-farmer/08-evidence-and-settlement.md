# Stage 8 — Evidence and settlement

A fixed-seed 365-day year must produce observable evidence that all layers are live.

## What works

The season writes `gridQuality` into canonical state at Night (`grid-tick.ts:871-877,969-970`), and `gridQualityFactorFor` moves yield/settlement through `crop-completion.ts:1297,1503`. `lastGridTickStats()` and `sessionSpatialTelemetry` (`runner/session-commit.ts:49-58`) provide checksum and cache telemetry per session. `bun test tests/unit/engine/grid-tick-wiring.test.ts` passes 17/17 and `bun scripts/bench/tick-bench.ts` shows a 3.7 MB raster with 1,460-tick cadence supported.

## What is broken or missing for an AI agent

Evidence is operator-side, not agent-side: `buildObservation` (`engine/observe.ts`) exposes no grid quality or layer values, and `get_grid_status` returns a cached nightly checksum rather than `gridLiveChecksum`. Most reserved rasters remain at seed values for the whole year by design; the agent cannot distinguish "reserved" from "live but unchanged" at the tool surface.

## How to fix it

Project `gridQuality.qDay/qDayByZone`, `gridLiveChecksum(world)` and a sample of `LAYER_NAMES` values into `get_observation`/`get_field_status` (paginated) so the settled quality and layer truth are decision-visible.

## Evidence

[runtime-probed] test/bench results in probe log; harness `entryChecksum` vs live checksum divergence. [source-verified] `grid-tick.ts:871-877,969-970`; `crop-completion.ts:1297,1503`; `runner/session-commit.ts:49-58`.

# Stage 5 — Live callers

Question: are `burnFactorsForSoil` and the threshold table reached from a tool-driven work order or only from tests and benches?

## What works

- **source-verified** `burnFactorsForSoil` has production callers in the scalar agronomy path
  (`engine/crop-nutrients.ts:284`), the grid kernel (`engine/spatial/kernels.ts:129`), the grid
  tick's burn receipt (`engine/spatial/grid-tick.ts:1219`) and the reserved kernels - all
  reached from the agronomy/grid tick, which runs from the standard tick system set invoked by
  `end_phase` on tool-driven work orders.
- **source-verified** `spatialNutrientSprayThresholdTable` is consumed by the dashboard
  observation (`_elysia/app/src/sessions/observation.ts:4279`) and tests.
- **source-verified** `qDayForCell`/`qDayRollup` are called by the grid close
  (`grid-tick.ts:1421`; kernels close) and `spatial/layers.ts#zoneMean`.

## Gaps

- The threshold table has no engine consumer: it is a readout for the dashboard, not an input to burn math (the constants are). That is acceptable but means an agent can only read it through the web UI, not through a farm tool.

## Fix

- Expose the table (or a compact version) through `get_field_status`/`get_zone_detail` so a tool-only agent can see the thresholds it is reasoning about.

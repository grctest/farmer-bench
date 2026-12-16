# Stage 1 — Orientation

Question: does `get_field_status` expose current compaction, soil moisture and trafficability before an operation is committed?

## What works

- **source-verified** `FieldState` carries `compaction` (and `deepCompaction`), and `get_field_status` projects it through `observe-views.ts` (the field row includes compaction and trafficability at lines 2379/3328). Soil water and the `trafficable` boolean are on the same row.
- **source-verified** `get_soil_report` publishes the persisted deep-compaction carryover with its disclosure and enabling tool (`DEEP_COMPACTION_ENABLING_TOOL = 'get_soil_report'`), so the agent can see carried compaction.
- **source-verified** `soilTrafficabilityReason` gives `frozen`/`saturated`/`trafficable` from live soil, and agronomy persists it every tick.

## Gaps

- The readout shows compaction but not the expected *uplift* of a planned pass (weight, tyre pressure, lane), so the agent cannot compare "pass now" vs "wait" in numbers.
- The yield factor implied by compaction is not shown.

## Fix

- `src/farmbench/engine/observe-views.ts`: add `compactionYieldFactor(field.compaction)` and a per-pass `projectedCompactionUplift` from the implement's catalog weight/pressure.

# Stage 1 - Orientation

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Field observations publish `trafficable` and the as-of stamps
  `trafficableSourceTick: clock.ticks` and
  `trafficableAsOf: "<year>:<day>:<phase>"` (observe.ts:4438-4439), so an agent
  knows the age of the read.
- `soilTrafficabilityReason` explains a blocked field
  (`src/farmbench/engine/soil.ts#soilTrafficabilityReason`, cross-referenced in
  `lat.md/crops.md#Soil`), and the work-window tool reports the trafficability
  verdict.
- `get_field_status` and the work-orders desk surface the same projection
  (`src/farmbench/tools/registry/observability.ts#getFieldStatus`).

## What is broken or missing

- The as-of stamp is the *current* clock tick at observation build time
  (observe.ts:4438), not the tick at which the trafficability value was last
  written. An agent reading after a scheduler-first tick sees a fresh stamp on a
  stale value, which is worse than no stamp.
- The observation does not say which system wrote the value.

## Fix

- Stamp the value's write tick (persisted with `trafficable`) rather than the observation clock, or have agronomy record `trafficableSettledTick` on the field.

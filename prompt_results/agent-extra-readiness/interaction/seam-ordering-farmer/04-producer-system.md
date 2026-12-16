# Stage 4 - Producer system

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/agronomy.ts#createAgronomySystem` is assembled at
  systems.ts:175-181 with a fixed field-scan parameter and runs per tick.
- Inside it, `settleFieldWeatherAndSoil` resolves local weather and soil water,
  then the field pass computes `trafficable = !floodActive && (soilTrafficable ||
  trafficOverride)` (agronomy.ts:1447-1472) and writes it into the returned field
  (`trafficable,` at agronomy.ts:1562).
- `soilTrafficable` is `isTrafficable(soil)` or a tile-reopened field
  (agronomy.ts:1457-1467), so drainage truth is included.

## What is broken or missing

- The producer writes only on its slot, index 4, after the scheduler's slot 3 in
  the same tick (tick.ts:30-31).
- `trafficable` is a boolean with no provenance (tick/phase) on the field, so a
  consumer cannot tell whether it is from this phase or an earlier one.

## Fix

- Add `trafficableSettledTick` to `FieldState` when writing, and (stage 2) decide the ordering intentionally.

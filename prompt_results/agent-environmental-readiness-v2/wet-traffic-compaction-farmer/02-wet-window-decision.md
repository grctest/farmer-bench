# Stage 2 — Wet-window decision

Question: do work-windows and trafficability gate a heavy pass, so driving on a field at field capacity is a real decision with a cost?

## What works

- **source-verified** `isTrafficable(soil)` returns false when frozen (<2 °C) or saturated (plant-available water ≥ 0.85 or WFPS ≥ 0.75); `assessWorkWindow` combines that with smoke/lightning into spray/harvest/outdoor verdicts, and the scheduler pauses untrafficable orders unless forced.
- **source-verified** forcing a pass is priced: `forcedWorkWeatherContext` supplies soil water/temperature, `terrainFuelUplift` adds mud/frozen fuel, and `FORCED_WORK_WEAR_MULTIPLIER` (1.5) raises wear.
- **source-verified** `coverFractionForField` and `slopePctForField` now derive cover and slope from field state for the runoff/erosion basis, so the wet-window cost is not a hardcoded proxy.

## Gaps

- The compaction consequence of a forced wet pass is not part of the work-window verdict (it is only the fuel/wear uplift); the "cost" the agent sees is incomplete.
- Only spray/harvest operations map to a work-window verdict; plant/till/haul can proceed on a saturated field without an override flag (see the mud-trafficability audit).

## Fix

- Include a projected compaction delta in the forced-pass result and in `get_action_capacity` warnings.

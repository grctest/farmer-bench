# Stage 2 - Wet-window decision

Do `work-windows` and trafficability gate a heavy pass, so driving on a field at field capacity
is a real decision with a cost?

## Public surface

- `src/farmbench/engine/soil.ts#soilTrafficabilityReason`, `#isTrafficable`,
  `#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` (0.85), `#TRAFFICABILITY_MAX_WFPS` (0.75).
- `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`, `#workWindowGate`,
  `#assessWorkWindow`.
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (traffic gate and
  `trafficOverride`), `src/farmbench/engine/machinery.ts` (forced-work wear/fuel uplift).

## What the design docs promise

`lat.md/weather.md#Work windows`: trafficability has two gates, spray/harvest/outdoor verdicts
all respect it, and a closed window refuses with `WORK_WINDOW_CLOSED` plus reason codes and an
enabling tool. `lat.md/scheduler.md`: `trafficOverride` permits forced work on untrafficable
ground and prices extra mud wear and fuel while the default gate pauses.

## Source trace

- `soilTrafficabilityReason` returns `frozen` below 2 C, `saturated` when plant-available
  water fraction >= 0.85 or WFPS >= 0.75, else `trafficable`.
- `createOperationWorkOrder` calls `workWindowGateForOrder(state, operation,
  isTrafficable(field.soil) || trafficOverride)`; a closed window refuses with
  `WORK_WINDOW_CLOSED` (or `TRAFFICABILITY`) and enabling tool data.
- `trafficOverride` is a work-order field (accepted by the schemas) and raises forced-work
  wear (`FORCED_WORK_WEAR_MULTIPLIER`) and fuel (`FORCED_WORK_FUEL_UPLIFT`).
- The harvest tool refuses `!field.trafficable` without the override
  (`registry-work-order-harvest.ts`).

## What works

- Trafficability is a real, state-derived gate on booking, and a forced pass is a deliberate,
  priced action (extra wear and fuel), not a free bypass.
- Frozen and saturated conditions are distinguished with reason codes.
- The work-window read exposes the verdict before an order is created.

## What is broken or missing for an AI agent

1. **The compaction "wet" threshold is above the trafficability ceiling (Medium).** A field is
   gated at WFPS 0.75 (or PAW 0.85), but `compactionUplift` and `compactionAfterPass` only apply
   the wet terms when WFPS > 0.85. A forced pass on a field that is untrafficable from moisture
   (WFPS 0.75-0.85, or at field capacity via PAW) is priced as **dry** (weight term 0.04, no
   +0.02 base, no +0.15 flat wet base). The exact scenario the lens names - driving at field
   capacity - is the one that escapes the wet penalty.
2. **The override's compaction cost is not shown (Medium).** The refusal and the order data
   quote the wear/fuel uplift but not the compaction uplift that will be written (see stage 1).
3. **No wet-window classification for tillage/planting on the work-window read (Low).**
   `workWindowOperationForOrder` maps every non-spray/non-harvest operation to `outdoor`, so
   the verdict does not distinguish a soil-engaging pass from a light one.

## How to fix

- Align the wet threshold with the trafficability limit (use WFPS > 0.75, or the PAW-based
  wetness, for the wet terms), or publish the two thresholds and why they differ.
- Include the projected compaction uplift in the `trafficOverride` response.
- Add a `tillage`/`soil_contact` work-window class with its own trafficability reason.

# Stage 3 — Feasibility

Question: does `checkIrrigationFeasibility` refuse a pass whose litres exceed discounted capacity, with a specific enabling tool?

## What works

- **source-verified** `checkIrrigationFeasibility` checks the burst gate, a real water right, soil saturation/wilting, permit acreage, remaining annual permit volume, and finally `capacityMm = wellCapacityMm(well, acres, clamp(droughtSeverity,0,1)) − pumpedToday`; exceeding it returns `WELL_CAPACITY_EXCEEDED` with `remainingCapacityMm`, `suggestedMm`, `enablingTool: 'irrigate_field'` and remedies `reduce_mm`/`split_across_days`/`end_drought`.
- **source-verified** the shared order-time gate `assertIrrigationOrderGates` passes `droughtSeverity: droughtSeverityForState(state)`, so the tool derives severity from state.
- **source-verified** `wellCapacityMm` throws for a zero/NaN well capacity (an invariant, not a dry well) and applies condition × availability.

## Gaps

- `checkIrrigationFeasibility` takes `droughtSeverity` as a caller field: the tool derives it correctly, but a direct engine caller can pass 0 and bypass the discount.
- The refusal is per pass; there is no "next day when severity drops" advice even though the drought event has an expiry.

## Fix

- Resolve severity inside feasibility from `state` (or make the argument a branded `DroughtSeverity` only `droughtSeverityForState` can produce), and add the event expiry to the refusal data.

# Findings and fixes — mud trafficability machine wear

Verdict **READY-WITH-GAPS**: the block is real and forced work is priced, but window mapping
is narrow and dispatch trusts a cached boolean.

## F1 [High] Work-window mapping covers only spray and harvest

- **Where:** `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder` and the
  `createWorkOrder` callers.
- **Why:** tillage, planting, fertilizing and hauling can dispatch without an
  `assessWorkWindow` trafficability verdict; only dispatch's field flag stops them.
- **Fix:** map every soil-contacting operation to its window verdict.
- **Evidence:** source-verified.

## F2 [High] Scheduler gates on a cached boolean

- **Where:** `src/farmbench/engine/scheduler/index.ts:604` (`field?.trafficable ?? true`).
- **Why:** if agronomy has not refreshed the flag this phase, dispatch can run on stale soil truth; a missing field defaults to trafficable.
- **Fix:** re-evaluate `isTrafficable(field.soil)` at dispatch and keep the flag for reporting.
- **Evidence:** source-verified.

## F3 [Medium] Reason string is discarded

- **Where:** `src/farmbench/engine/soil.ts#soilTrafficabilityReason` vs `field.trafficable`.
- **Fix:** persist and publish the reason (`frozen`/`saturated`) with the flag.
- **Evidence:** source-verified.

## F4 [Medium] Uplift constants are private and only apply to forced orders

- **Where:** `MUD_FUEL_UPLIFT`, `FROZEN_FUEL_UPLIFT`, `FORCED_WORK_WEAR_MULTIPLIER` in
  `src/farmbench/engine/machinery.ts`.
- **Fix:** export and publish them; drive the uplift from actual soil water/temperature rather than only the override flag.
- **Evidence:** source-verified.

## F5 [Medium] No paired wait-vs-force lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add a saturated-opening `traffic_wait`/`traffic_force` pair with a multi-day NAV metric and regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## Verified working

- **source-verified** `isTrafficable` blocks frozen (<2 °C) and saturated (PAW ≥0.85 or WFPS ≥0.75).
- **source-verified** `field.trafficable` is recomputed from live soil, drainage and flood.
- **source-verified** dispatch refuses/pauses untrafficable orders unless forced.
- **source-verified** forced work pays 1.5× wear and mud/frozen fuel uplift, settled to the ledger.

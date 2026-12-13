# Stage 6 - Wear, service and breakdown

Verdict: **Fully functional** (source-verified). Findings GH-06, GH-07 (Low).

## Claim under test

The header starts at 60, degrades from real work, fails more often when neglected, leaves available capacity when grounded, contributes to combine fuel burn, has a reachable priced service order, and alerts before failure.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Wear | `src/farmbench/engine/machinery.ts#applyMachineWear` 301-330 (`hours*wearFactor*0.1`, cap 5, weather multiplier, resale recomputed) | source-verified |
| Header hours | `src/farmbench/engine/machinery-system.ts#workingHeaderMachineId` 240-257 matches the order's header to the fleet; the header receives `lastProgressHours` | source-verified |
| Header hazard | `machinery.ts#isHeaderMachine` 355 + `#headerBreakageHazard` 399-425 (base 0.015, steeper ramp, cap 0.25); consumed at machinery-system.ts 437-445 | source-verified |
| Neglect | `#machineryNeglectUpliftWithLedger` + `#machineBreakdownProbability` (cap 0.6) | source-verified |
| Grounding | `#machineGrounded` 758-760 (<40); `machineWorkRateFactor` 0 below it; scheduler verdict refuses a grounded header (machine-capability.ts 199-236) | source-verified |
| Fuel | `#machineFuelBurnL` 1621-1649; combine 32 L/h; header has no tank and is not the power unit | source-verified |
| Service | `schedule_maintenance` (order 47); `machineHoursUntilService`/`machineServiceOverdue`; `machinery-system.ts#runScheduledMaintenance` posts the cost | source-verified |
| Pre-failure alert | `observe-alerts.ts` 1576-1595 `machine:condition_service:<id>` below condition 70, high below 50, enabling `repair_machine` | source-verified |

## GH-06 (Low): header load does not change combine fuel burn

Fuel is charged only to the power unit at its catalog rate (`machinery-system.ts` 400-420, 775-794). The corn header's 8-row load adds no term, so grain and corn headers burn the same 32 L/h. Fix: a bounded published header-load uplift keyed by the bound header row. Positive regression: a wider/heavier header raises L/h. Negative: no header leaves the base rate.

## GH-07 (Low): a header acquires engine hours from wear

`applyMachineWear` converts a null `engineHours` into the worked hours (`machinery.ts` 320-322). The header opens with `engine_hours: null` (equipment.json 1035), then gets a numeric engine-hour clock that feeds service, auction hours depreciation and the age proxy. Fix: keep `engineHours` null for non-engine implements and track `workHours` separately. Positive regression: header work hours rise. Negative: engine hours stay null and no engine service is due.

## Notes

- Header breakage is independent of the combine's engine-hour service by design.
- Cold-season wear multiplier is `COLD_WEAR_MULTIPLIER` 4 (`machinery.ts` 206); recorded as a calibration observation.

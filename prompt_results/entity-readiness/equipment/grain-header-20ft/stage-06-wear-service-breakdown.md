# Stage 6 - Wear, service and breakdown

Verdict: **Fully functional** (source-verified). Findings GH-06, GH-07 (Low).

## Claim under test

The header starts at condition 60, degrades from real work hours/acres, fails more often when neglected, is removed from capacity when grounded, burns fuel as part of the combine, has a reachable priced service order, and is alerted before failure.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Wear | `src/farmbench/engine/machinery.ts#applyMachineWear` (301-330): `hours * wearFactor * 0.1` capped at 5 points, weather multiplier, resale recomputed | source-verified |
| Header hours | `src/farmbench/engine/machinery-system.ts#workingHeaderMachineId` (240-257) matches the order's header to the fleet record, so the header receives `lastProgressHours` | source-verified |
| Header hazard | `machinery.ts#isHeaderMachine` (355) + `#headerBreakageHazard` (399-425): own cutterbar curve (base 0.015, steeper ramp), cap 0.25; consumed in `machinery-system.ts` 437-445 | source-verified |
| Neglect | `#machineryNeglectUpliftWithLedger` + `#machineBreakdownProbability` (cap 0.6) | source-verified |
| Grounding | `#machineGrounded` (758-760) condition < 40; `machineWorkRateFactor` returns 0 below it; scheduler verdict refuses a grounded header (machine-capability.ts 199-236) | source-verified |
| Fuel | `#machineFuelBurnL` (1621-1649) with the combine's 32 L/h catalog rate; header has no tank and is not the power unit, so it draws no fuel | source-verified |
| Service | `schedule_maintenance` (order 47) books Night service; `#machineHoursUntilService`/`#machineServiceOverdue`; `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` posts the cost | source-verified |
| Pre-failure alert | `src/farmbench/engine/observe-alerts.ts` 1576-1595: `machine:condition_service:<id>` when condition < 70, high below 50, `enablingTool: repair_machine` | source-verified |

## GH-06 (Low): header load does not change combine fuel burn

`machineFuelBurnL` is called only for the power unit (`machinery-system.ts` 400-420), using the combine's catalog `fuel_l_per_hour` (32). The header's width/type contributes no load term, so a 20 ft header and an 8-row corn header burn identically. Fix: add a bounded header-load uplift to the power unit's rate keyed by the bound header row (e.g. a published `header_load_uplift_pct`), with the no-header case at zero. Positive regression: a wider header raises L/h. Negative: no header leaves the base rate.

## GH-07 (Low): a header acquires engine hours from wear

`applyMachineWear` sets `engineHours = machine.engineHours === null ? hours : machine.engineHours + hours` (`machinery.ts` 320-322). A header opens with `engine_hours: null` (equipment.json 1030) but after one pass has a numeric engine-hour value, which then feeds the service clock (`machineHoursUntilService`), auction `hoursFactor` and age proxy. Fix: keep `engineHours` null for non-engine implements and track a separate `workHours` field. Positive regression: header work hours rise. Negative: header engine hours stay null and do not trigger engine service.

## Notes

- Cold-season wear uses `COLD_WEAR_MULTIPLIER` 4 (`machinery.ts` 206, used at `machinery-system.ts` 455). The prior audit flagged the documented 2 vs 4 as Low; lat.md does not publish a number, so it is recorded as a calibration observation rather than an open defect.
- Header breakdown is independent of the combine's engine-hour service, which is the intended design.

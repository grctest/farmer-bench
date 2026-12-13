# Stage 6 - Wear, service and breakdown

Verdict: **Fully functional** (source-verified), with UT-05 on scheduled-service valuation.

## Claim under test

`machineHoursUntilService` triggers at 100 engine-hours or 500 km;
`machineMaintenanceCostCents` charges 2% of value + 12,000c; `breakdownHazard` is
`min(.25, .01 + .15 x ((100-condition)/100) x min(1, hours/10))`, capped at .6 under neglect or
cold; a breakdown sets `outOfService`, readiness in 2 days (5 if condition < 20), pauses bound
orders, and `schedule_maintenance` is the recovery.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 100 h interval | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` (277), `#machineHoursUntilService` (282-290) | source-verified |
| 500 km interval | `#MACHINE_SERVICE_DISTANCE_KM` (695), `#machineServiceOverdue` (783-797), odometer `#accumulateMachineOdometerKm` (2280+) with `#MACHINE_ODOMETER_KM_PER_HOUR` 10 (2235) | source-verified |
| Cost 2% + 12,000 | `#machineMaintenanceCostCents` (292-299): `PROVISIONAL_SERVICE_PARTS_RATE` 0.02, `PROVISIONAL_SERVICE_FEE_CENTS` 12_000 | source-verified |
| Hazard formula and 0.25 cap | `#breakdownHazard` (342-360) | source-verified |
| 0.6 combined cap | `#machineBreakdownProbability` (362-382) | source-verified |
| Breakdown sets outOfService and 2/5-day readiness | `machinery-system.ts` 495-515: `outOfService: true`, `readyTickAfterDays(ticks, condition < 20 ? 5 : 2)`; `#readyTickAfterDays` (1256+) | source-verified |
| Bound orders pause | `machinery-system.ts` 550-570 (`machine breakdown` pause) | source-verified |
| Night service runs | `machinery-system.ts` 679-681, `#runScheduledMaintenance` (2707-2800) | source-verified |
| Recovery tool | `schedule_maintenance` registered in the machinery tool entries | source-verified |

## Finding UT-05 (Medium)

Routine service restores condition to 100 for `2% of value + 12,000c`:
`runScheduledMaintenance` calls `repairMachine(machine, 100 - machine.condition, 0)` and then
posts `machineMaintenanceCostCents` (`machinery-system.ts` 2750, 2776-2799). For a used tractor
bought at 1,470,000c the service costs 41,400c while condition jumps 58 -> 100, raising resale NAV
by roughly `2,800,000 x 0.42` discounted by hours/age and the 25% haircut - hundreds of thousands
of cents. Cash resale remains below the purchase price, but NAV-based scoring and credit can be
gamed by repeated service of a worn unit. Fix: price preventive service from the same
condition-gain repair basis, or cap the condition restored by a routine service.
Positive regression: the NAV gain of a service never exceeds its posted cost. Negative
regression: a 100-hour service still resets the hour and odometer clocks.

## Notes

Neglect uplift comes from overdue hours plus ledger machinery debt
(`#machineryNeglectUpliftWithLedger` 2212-2234), and a zero-hour order yields hazard 0.

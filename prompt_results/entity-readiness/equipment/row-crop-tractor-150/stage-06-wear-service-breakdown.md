# Stage 6 - Wear, service and breakdown

Verdict: **Fully functional** (source-verified), with RT1-05 on service valuation.

## Claim under test

Service triggers at 100 engine-hours or 500 km; cost is 2% of value + 12,000c; `breakdownHazard` is
`min(.25, .01 + .15 x ((100-condition)/100) x min(1, hours/10))`, capped at .6 under neglect or
cold; a breakdown sets `outOfService`, readiness 2 days (5 if condition < 20), pauses bound orders,
and `schedule_maintenance` is the recovery.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 100 h / 500 km | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` (277), `#machineHoursUntilService` (282-290), `#MACHINE_SERVICE_DISTANCE_KM` (695), `#machineServiceOverdue` (783-797) | source-verified |
| Cost 2% + 12,000 | `#machineMaintenanceCostCents` (292-299) | source-verified |
| Hazard formula / 0.25 cap | `#breakdownHazard` (342-360) | source-verified |
| 0.6 combined cap | `#machineBreakdownProbability` (362-382) | source-verified |
| Breakdown readiness | `src/farmbench/engine/machinery-system.ts` 495-515 (`condition < 20 ? 5 : 2`) | source-verified |
| Orders pause | 550-570 | source-verified |
| Night service | 679-681; `#runScheduledMaintenance` (2707-2800) | source-verified |

## Finding RT1-05 (Medium)

Scheduled service restores condition to 100 for `2% of value + 12,000c`
(`runScheduledMaintenance` 2750, 2776-2799). For a used 150-hp tractor (3,675,000c) the cost is
85,500c, while condition 58 -> 100 raises the appraisal numerator by `7,000,000 x 0.42 =
2,940,000c` before hours/age and the 25% haircut. NAV-based scoring/credit can be gamed by
servicing a worn unit even though cash resale stays below the purchase price. Fix: price service
from the condition-gain repair basis or cap the restored condition. Positive regression: NAV gain
<= posted cost. Negative regression: service still resets both clocks.

## Notes

Neglect uplift combines overdue hours with ledger machinery debt
(`#machineryNeglectUpliftWithLedger` 2212-2234).

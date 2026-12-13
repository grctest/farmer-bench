# Stage 6 - Wear, service and breakdown

Verdict: **Fully functional** (source-verified), with C7-04 on service valuation.

## Claim under test

100 h / 500 km service; 2% + 12,000c; `breakdownHazard` capped .25 and .6 combined; breakdown
during harvest sets `outOfService`, 2/5-day readiness, pauses bound orders; `schedule_maintenance`
recovers.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Intervals | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` (277), `#machineHoursUntilService` (282-290), `#MACHINE_SERVICE_DISTANCE_KM` (695), `#machineServiceOverdue` (783-797) | source-verified |
| Cost | `#machineMaintenanceCostCents` (292-299) | source-verified |
| Hazard/caps | `#breakdownHazard` (342-360); `#machineBreakdownProbability` (362-382) | source-verified |
| Readiness | `src/farmbench/engine/machinery-system.ts` 495-515 | source-verified |
| Orders pause | 550-570 | source-verified |
| Night service | 679-681; `#runScheduledMaintenance` (2707-2800) | source-verified |

## Finding C7-04 (Medium)

Scheduled service restores condition to 100 for `2% of value + 12,000c` (`runScheduledMaintenance`
2750, 2776-2799). A used combine at 4,987,500c pays 111,750c while condition 58 -> 100 adds
`9,500,000 x 0.42 = 3,990,000c` to the appraisal numerator before factors. NAV-based scoring and
credit can be gamed. Fix: price service from the condition-gain repair basis or cap restored
condition. Positive regression: NAV gain <= posted cost. Negative regression: clocks still reset.

## Notes

A breakdown during harvest pauses the order (no free completion) and the missed window has crop consequences.

# 6. Wear, service and breakdown

## Scope

100 h / 500 km service clock, maintenance pricing, breakdown hazard with 0.6 cap, breakdown out-of-service and order pausing, and `schedule_maintenance` recovery.

## Trace

| Gate | Public tool/action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Service clock | `schedule_maintenance` | order 47, phase `E` | `machineHoursUntilService` | remaining = max(0, 100 − (engineHours − lastServiceEngineHours)); `machineServiceOverdue` also fires at `odometerKm >= 500` | Night | `lastServiceEngineHours`, `odometerKm` | `hoursUntilService`, `dueInKm`, `SERVICE_DUE` | — | `engine/machinery.ts#machineHoursUntilService`, `#machineServiceOverdue` | source-verified |
| Service price | `schedule_maintenance` | phase `E` | `machineMaintenanceCostCents` | max(dealer repair quote for 100−condition, NAV gain) | Night `runScheduledMaintenance` debits same amount | — | cost returned | `repairs` debit / cash credit | `machineMaintenanceCostCents`, `runScheduledMaintenance` | source-verified |
| Service gate | `schedule_maintenance` | phase `E` | handler | `SERVICE_NOT_DUE` unless overdue; `MAINTENANCE_ALREADY_SCHEDULED`; sets `maintenanceScheduled:true` | Night heals to 100, resets `lastServiceEngineHours`, `odometerKm:0` | `maintenanceScheduled` | `MAINTENANCE_DEFERRED` if cash short | — | `tools/registry/machinery.ts` (schedule_maintenance) | source-verified |
| Breakdown hazard | Night | — | `breakdownHazard` | `min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))`; `machineBreakdownProbability` adds neglect + cold risk capped at 0.6 | `rollBreakdown` seeded `machinery` stream | — | — | — | `engine/machinery.ts#breakdownHazard`, `#machineBreakdownProbability` | source-verified |
| Breakdown outcome | Night | — | `rollBreakdown` | sets `outOfService:true`, `readyTick = readyTickAfterDays(ticks, repairQuote.days)`, `partsStatus`, `workshopJobId`; pauses bound orders (`machine breakdown`) | Night pause pass | `outOfService`, `readyTick`, `repairTimeDays` | pause reason `machine breakdown`; recovery `repair_machine` | — | `engine/machinery-system.ts` | source-verified |
| Downtime rule | — | — | `repairDowntimeDays` | base 2 if `conditionGain <=20` else 4, + parts delay (0/2/5) − express − yard, floored 1 | — | — | — | — | `engine/machinery.ts#repairDowntimeDays` | source-verified (F-01) |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Service at 100 h or 500 km | source-verified | `machineHoursUntilService`, `machineServiceOverdue` |
| Maintenance cost floored at restored NAV | source-verified | `machineMaintenanceCostCents` |
| Hazard formula and 0.6 cap | source-verified | `breakdownHazard`, `machineBreakdownProbability` |
| Breakdown sets `outOfService` and pauses orders | source-verified | `machinery-system.ts` breakdown + pause path |
| "5 days if condition < 20" is not implemented | source-verified | `repairDowntimeDays` (F-01) |

## Stage verdict

**Partially functional** — service, hazard, breakdown and pausing are real; the documented condition-based 5-day readiness is missing (F-01).

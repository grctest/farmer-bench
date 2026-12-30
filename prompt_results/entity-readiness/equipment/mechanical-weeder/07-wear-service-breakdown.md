# 7. Wear, service and breakdown

## Scope anchor

`applyMachineWear` computes `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)`
per period and persists hours/condition. Service due at 100 engine-hours or
500 km with `machineHoursUntilService` counting down. `runScheduledMaintenance`
debits the condition-gain quote (floored at the NAV it records);
`breakdownHazard` = `min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1,hours/10))`,
capped at 0.6, on a live tick with a disclosed alert.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Wear formula | `engine/machinery.ts#applyMachineWear` (line 252) | `wearPoints = min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1+overload))`; `condition = max(0, condition − wearPoints)`; accumulates `engineHours`; recomputes `resaleValueCents` and `fullConditionValueCents`; records `mudWorkHours`/`weatherWearDeltaPct` when weather > 1. | source-verified |
| Wear caller | `engine/machinery-system.ts#createMachinerySystem` machine loop (lines 316-580) | Runs for every machine connected to an order whose `lastProgressTick === clock.ticks` (power unit or working implement), computes `weather`, `freezing`, `wearFactor` (4 frozen / 0.5 in-season), then calls `applyMachineWear`. | source-verified |
| Service clock | `machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` = 100, `#machineHoursUntilService` (line 227), `#MACHINE_SERVICE_DISTANCE_KM` = 500, `#machineServiceOverdue` | `hoursUntilService = max(0, 100 − (engineHours − lastServiceEngineHours))`; overdue when ≤0 or `odometerKm ≥ 500`. `applyMachineOdometer` accrues km from field hours on every phase (unconditional, runs in every ruleset). | source-verified |
| Scheduled service | `machinery-system.ts#runScheduledMaintenance` (line 2829), `machineMaintenanceCostCents` (machinery.ts ~210) | Night pass services both scheduled machines and overdue ones. Cost = max(dealer condition-gain quote, NAV uplift it will record). Posts `repairs` debit / `cash` credit once, restores condition to 100, resets `lastServiceEngineHours = engineHours` and `odometerKm = 0`, clears `maintenanceScheduled`. Insufficient cash defers with `MAINTENANCE_DEFERRED`. | source-verified |
| Breakdown hazard | `machinery.ts#breakdownHazard` (line 288), `#machineBreakdownProbability` | `0.01 + 0.15 × conditionFactor × min(1, hours/10)` capped 0.25; `machineBreakdownProbability` adds neglect and cold-start uplift and caps the total at 0.6. `rollBreakdown` runs per machine in the live machine loop. | source-verified |
| Breakdown consequence | `machinery-system.ts` (`broken`, `structuralBroken`, `outOfService`, `readyTick`), `repairMachine` | On breakdown: machine set `outOfService: true`, `readyTick = now + repairQuote.days`, spill record, repair job id; active work orders pause (`pausedReason: 'machine breakdown'`). Observation names `repair_machine` and the paused order (observe-views.ts ~7491). | source-verified |
| Threshold grounding | `machinery.ts#GROUNDED_CONDITION` = 40, `#machineGrounded` (line 767) | Pauses the active order (`machine grounded — service required`, notice `MACHINE_GROUNDED` with `repair_machine`). | source-verified |

## End-to-end trace

`runScheduler` advances order → `createMachinerySystem` on the same tick computes
`workWeatherContext` → `applyMachineWear` (condition/engineHours) →
`rollBreakdown` (probabilistic) → pauses/out-of-service or continues → Night
`runScheduledMaintenance` (when overdue) → observation alerts
(`machine:condition_service`, `MACHINE_GROUNDED`, `SERVICE_DUE`).

## Verdict

**Fully functional (source-verified)** for wear, service and breakdown.

## Related findings

- F-04: weather multiplier precedence and resale-basis docs drift (see
  [findings-and-fixes.md](findings-and-fixes.md)).

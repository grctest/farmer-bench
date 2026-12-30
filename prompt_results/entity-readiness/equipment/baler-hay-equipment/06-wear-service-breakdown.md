# 6. Wear, service and breakdown

## Scope

`applyMachineWear` (min(5, hours × wearFactor × 0.1 × weatherWearMultiplier); cold wearFactor 4 vs 0.5 mild); service at 100 h / 500 km (`machineHoursUntilService`, `runScheduledMaintenance` at the condition-gain repair quote floored at NAV); `breakdownHazard` (min(.25, .01 + .15 × ((100−condition)/100) × min(1, hours/10)), capped 0.6); `machineWorkRateFactor` (1 ≥70, 0.8–0.9 at 40–69, 0 below 40).

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| Wear formula `min(5, hours × wearFactor × 0.1 × weatherMultiplier)` | `src/farmbench/engine/machinery.ts#applyMachineWear` (252) | source-verified | Pass |
| Cold wearFactor 4 vs mild 0.5 | `machinery.ts#COLD_WEAR_MULTIPLIER` (4); `src/farmbench/engine/machinery-system.ts` wear pass `freezing ? COLD_WEAR_MULTIPLIER : 0.5` | source-verified | Pass |
| Wear applied per work pass incl. the baler implement | `machinery-system.ts` wear map (matches `workingMachineId` / header id) | source-verified | Pass |
| Service clock 100 h | `machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` (100), `#machineHoursUntilService` (227) | source-verified | Pass |
| Service clock 500 km | `machinery.ts#MACHINE_SERVICE_DISTANCE_KM` (500), `#machineServiceOverdue` (792), `applyMachineOdometer` (2518) | source-verified | Pass |
| Night routine service at condition-gain repair quote (floored at NAV) | `machinery.ts#machineMaintenanceCostCents` (240); `machinery-system.ts#runScheduledMaintenance` (2829) | source-verified | Pass (cash check, deferral notice, once-keyed) |
| Breakdown hazard formula / cap | `machinery.ts#breakdownHazard` (288); `#machineBreakdownProbability` (cap 0.6) | source-verified | Pass |
| Work-rate factor bands | `machinery.ts#machineWorkRateFactor` (362); consumed in `scheduler/index.ts` capacity and `crop-operations.ts` condition factor | source-verified | Pass (`condition < 40 → 0`) |
| Grounded pauses the order | `scheduler/index.ts`, `machinery-system.ts` (`MACHINE_GROUNDED` notice) | source-verified | Pass |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `get_machinery_status` (condition, engineHours, hoursUntilService, odometerKm, dueInKm); `schedule_maintenance` (order 47, phase E, schedules next Night); `repair_machine`. |
| Registration / availability | `machineryToolEntries`; `availableToolsForState` phase M/A/E for `schedule_maintenance` (E). |
| Handler | `schedule_maintenance` sets `maintenanceScheduled`; `runScheduledMaintenance` runs at Night, debits `repairs`, restores condition to 100, resets `lastServiceEngineHours`/`odometerKm`. |
| Engine mutation | `applyMachineWear` updates `condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `resaleValueCents` (via `withRecomputedResale`). |
| Scheduler / Night caller | `createMachinerySystem` wear + breakdown + `runScheduledMaintenance` + `applyMachineOdometer`. |
| Persisted state & invariants | `machine.condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `maintenanceScheduled`. |
| Observation / alert | `SERVICE_DUE`, `MACHINE_GROUNDED`, `MAINTENANCE_DEFERRED` notices; alerts map to tools. |
| Ledger / NAV settlement | `repairs` debit + `cash` credit; repair restores `resaleValueCents`. |
| Exact source symbol(s) | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#breakdownHazard`, `#machineWorkRateFactor`, `#machineMaintenanceCostCents`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#runScheduledMaintenance`, `#applyMachineOdometer`. |

## Detail

- **Cold wear** — a winter bale pass wears the baler and tractor 8× faster than a mild-season pass (4 vs 0.5).
- **Service** — crossing 100 engine-hours or 500 km triggers the Night service; if cash is short it defers with `MAINTENANCE_DEFERRED` and no partial posting.
- **Breakdown** — a pass at 40% condition and 10 h yields hazard 0.01 + 0.15×0.6×1 = 0.10 (capped 0.25; uplift capped 0.6).
- **Work rate** — a 50%-condition baler works at ~0.833 rate, reducing acres/h and bales made.

## Stage status

**Fully functional (source-verified).** No runtime probe.

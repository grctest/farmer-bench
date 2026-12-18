# Stage 6 — Wear, service and breakdown

**Stage verdict: Fully functional**

Wear, cold-season multiplier, work-rate grounding, service intervals and breakdown hazard are all live engine authorities consumed by real work and by `mix_tmr`.

## Complete trace

| Element | Current reality | Evidence class / source symbol |
|---|---|---|
| Wear formula | `applyMachineWear` adds `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1+overloadUplift))` and recomputes resale via `withRecomputedResale`. | source-verified — `engine/machinery.ts#applyMachineWear` lines 265–295. |
| Cold vs mild | `COLD_WEAR_MULTIPLIER = 4`, mild `wearFactor = 0.5` in `mix_tmr`. | source-verified — `machinery.ts#COLD_WEAR_MULTIPLIER`; `tools/registry/inputs.ts` line 997. |
| Work rate / grounding | `machineWorkRateFactor` = 1 at ≥70, 0.8–0.9 at 40–69, 0 below `GROUNDED_CONDITION = 40`; `machineGrounded` gates binding and `mix_tmr`. | source-verified — `machinery.ts#machineWorkRateFactor`, `#machineGrounded`, `#GROUNDED_CONDITION`; `engine/scheduler/machine-capability.ts`; `inputs.ts` lines 841–855. |
| Service due | `machineHoursUntilService` uses `MACHINE_SERVICE_INTERVAL_HOURS = 100`; `machineServiceOverdue` also checks `MACHINE_SERVICE_DISTANCE_KM = 500` odometer. `mix_tmr` refuses an overdue wagon naming `schedule_maintenance`. | source-verified — `machinery.ts#machineHoursUntilService`, `#machineServiceOverdue`; `inputs.ts` lines 867–877. |
| Service execution | Night `runScheduledMaintenance` charges `machineMaintenanceCostCents` (condition-gain quote floored at NAV uplift), posts one balanced entry, restores condition via `repairMachine`, resets hour/odometer clocks; insufficient cash defers with a notice and no partial posting. `SERVICE_DUE` notice names `schedule_maintenance`. | source-verified — `engine/machinery-system.ts#runScheduledMaintenance` lines 2680–2779; `machinery.ts#machineMaintenanceCostCents`. |
| Breakdown hazard | `breakdownHazard = min(0.25, 0.01 + 0.15 × ((100-condition)/100) × min(1,hours/10))`; `machineBreakdownProbability` caps uplifted total at 0.6. | source-verified — `machinery.ts#breakdownHazard`, `#machineBreakdownProbability`. |
| Wear value conservation | Every condition write goes through `withRecomputedResale` from the stable `fullConditionValueCents` basis. | source-verified — `machinery.ts#withRecomputedResale`. |

## Evidence matrix

| Claim | Class | Result |
|---|---|---|
| Wear adds min(5, hours×wearFactor×0.1×weather) with cold 4 vs 0.5 | source-verified | Pass |
| Service due at 100 h / 500 km and charged at condition-gain quote floored at NAV | source-verified | Pass |
| Breakdown hazard formula and 0.6 cap | source-verified | Pass |
| Grounding stops real mixing/binding rather than only status | source-verified | Pass |

## Stage findings

- None.

Back to [README index](README.md).

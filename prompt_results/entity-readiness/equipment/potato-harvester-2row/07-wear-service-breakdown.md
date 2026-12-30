# 7. Wear, service and breakdown

## Scope

Per-tick wear, condition persistence, the 100 h / 500 km service interval, the Night service debit, the breakdown hazard formula and its live evaluation, and stone-ingestion damage.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Wear formula `min(5, hours × wearFactor × 0.1 × weatherMultiplier)` | `applyMachineWear` (`src/farmbench/engine/machinery.ts` 252) | source-verified | Pass — with bounded loader-overload uplift; `mudWorkHours` / `weatherWearDeltaPct` stamped when weather > 1 |
| Hours and condition persisted | `machine.engineHours`, `condition`, `withRecomputedResale` | source-verified | Pass |
| Service due at 100 h or 500 km | `machineHoursUntilService` (227), `MACHINE_SERVICE_INTERVAL_HOURS = 100` (224), `MACHINE_SERVICE_DISTANCE_KM = 500` (652), `machineServiceOverdue` (787) | source-verified | Pass — odometer additive via `applyMachineOdometer` every phase (`machinery-system.ts` 723) |
| Night service debit floored at recorded NAV | `runScheduledMaintenance` (`machinery-system.ts` 2829) uses `machineMaintenanceCostCents` (max of repair quote and NAV gain) and resets `lastServiceEngineHours`, `odometerKm = 0` | source-verified | Pass |
| Service due is a live availability gate | `machineCapabilityVerdict` `DUE_SERVICE` (`machine-capability.ts` 274) | source-verified | Pass — also a `SERVICE_DUE` observation notice |
| Breakdown hazard formula | `breakdownHazard` (`machinery.ts` 288): `min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))` | source-verified | Pass |
| Hazard capped at 0.6 with neglect/cold uplifts | `machineBreakdownProbability` (`machinery.ts` ~300) | source-verified | Pass |
| Hazard evaluated on a live tick with disclosure | `createMachinerySystem` (`machinery-system.ts` 430-560) rolls `rollBreakdown`, pauses the order `'machine breakdown'`, sets `outOfService`, `readyTick`; observation names `repair_machine` | source-verified | Pass |
| Stone-ingestion damage raises hazard | `postHarvestLedger` (`crop-completion-harvest.ts` 575–640) posts `Harvester stone damage`, reduces condition via `withRecomputedResale` (so `breakdownHazard` rises) | source-verified | Pass **only when the lifter is `order.machineId`** — in the valid tractor-as-machine binding the loss lands on the tractor, not the lifter (HARV-08) |
| Stone strike is seeded, not guaranteed | `stoneDamageProbability(field.stoneLoad)` rolled on `stones.damage` stream | source-verified | Pass |

## End-to-end trace

- **Public tool/action**: `get_machinery_status`, `schedule_maintenance`, `repair_machine`, `get_observation`.
- **Schema**: `schedule_maintenance` takes `machineId`; service is also automatic when a 100 h/500 km interval is crossed.
- **Handler → engine**: `schedule_maintenance` sets `maintenanceScheduled` (or schedules Night booking); `createMachinerySystem` runs `applyMachineWear` and `runScheduledMaintenance` at Night.
- **Scheduler/Night caller**: `createMachinerySystem` (line 266) invokes wear, breakdown and `runScheduledMaintenance` (line 725).
- **Persisted state**: `machine.condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, `workshopJobId`.
- **Observation/alert**: `SERVICE_DUE`, `MACHINE_BREAKDOWN` (observe-alerts 5582), `MACHINE_GROUNDED`, `NOTICE-BREAKDOWN` pause reason; `get_machinery_status` fields.
- **Ledger/NAV**: service debit `repairs`/`cash`; `withRecomputedResale` updates NAV.
- **Invariants**: condition bounded; `assertStateInvariants` each tick.

## Verdict

**Partially functional**. Wear, service, breakdown hazard and the Night pass are real and consequential. The one material defect is that stone-ingestion condition damage is applied to `order.machineId`; in the only valid 150 hp tractor + trailed-lifter binding that is the tractor, so the lifter whose pickup ingested the stone does not take the condition hit (HARV-08).

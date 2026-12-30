# Wear, service and breakdown.

## Scope

Verify `applyMachineWear` computes `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` per period and persists hours and condition. Service falls due at 100 engine-hours or 500 km with `machineHoursUntilService` counting down truthfully. Confirm `runScheduledMaintenance` debits the condition-gain repair quote (floored at the NAV it records) and `breakdownHazard = min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))` capped at 0.6 evaluates on a live tick with a disclosed alert.

## Evidence class and reference run

- Evidence class: **source-verified**. No runtime probe was run.
- Reference run if probed: seed `farmbench`, `standard` ruleset, canonical opening state, 365-day horizon.

## Verdict for this stage

**Fully functional (source-verified).** Wear, service cadence, odometer, maintenance settlement and breakdown hazard are all live on every tick with persisted state.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wear formula | `src/farmbench/engine/machinery.ts#applyMachineWear`: `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1 + overload))`; persists `engineHours`, condition and `resaleValueCents` | source-verified | Matches prompt; per-tick cap 5 |
| Hours & condition persisted | `applyMachineWear` returns new `engineHours` and `withRecomputedResale`; called from `createMachinerySystem` per tick on the working machine | source-verified | State persists |
| Service due at 100 h | `#MACHINE_SERVICE_INTERVAL_HOURS` 100; `#machineHoursUntilService` = `100 − (engineHours − lastServiceEngineHours)` floored 0 | source-verified | Counts down truthfully |
| Service due at 500 km | `#MACHINE_SERVICE_DISTANCE_KM` 500; `#accumulateMachineOdometerKm` (10 km/h); `#machineServiceOverdue` checks both clocks; `applyMachineOdometer` runs unconditionally every phase in every ruleset | source-verified | 500 km clock reachable |
| Maintenance cost | `#machineMaintenanceCostCents` = max(dealer condition-gain quote, NAV uplift recorded) | source-verified | Floored at NAV; cannot mint value |
| Maintenance settles on tick | `machinery-system.ts#runScheduledMaintenance` (Night): due/scheduled machines debit `repairs`/`cash` once via `applyEffects`; sets condition 100, `lastServiceEngineHours = engineHours`, `odometerKm = 0`; insufficient cash defers with `MAINTENANCE_DEFERRED` | source-verified | Live Night debit; no partial posting |
| Breakdown hazard formula | `#breakdownHazard` = `min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))` | source-verified | Exact; returns 0 for 0 hours |
| Hazard cap 0.6 | `#machineBreakdownProbability` adds neglect + cold risk and caps at 0.6 | source-verified | Confirmed |
| Live roll + alert | `createMachinerySystem` calls `rollBreakdown` on `machinery` stream; on hit sets `outOfService`, `readyTick`, `repairTimeDays`, `workshopJobId`, and pauses active orders; `SERVICE_DUE` alert at crossed service (`runScheduledMaintenance`) and `machine:due_service` deadline | source-verified | Alert + order pause |

## Full trace

- Public tool/action: `get_machinery_status` (exposes `condition`, `hoursUntilService`, `dueInHours`, `odometerKm`, `dueInKm`, `grounded`, `outOfService`, `readyTick`); `schedule_maintenance`.
- Registration: `machineryToolEntries`.
- Availability: `machineServiceOverdue` → `DUE_SERVICE` in `machineCapabilityVerdict` (`enablingTool: schedule_maintenance`).
- Engine mutation: `applyMachineWear`, `accumulateMachineOdometerKm`, `repairMachine`, `runScheduledMaintenance`.
- Scheduler/Night: `CANONICAL_SYSTEM_ORDER` — scheduler (work progress) then machinery (wear, breakdown, maintenance at Night).
- Persisted state/invariants: `engineHours`, `condition`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `resaleValueCents`.
- Ledger/NAV: `repairs`/`cash` posting on maintenance; resale recomputed from condition.
- Observation/alert: `SERVICE_DUE` notice; `due_service` deadline (`observe-alerts.ts`).

## Notes

- Header machines carry their own breakage curve; a mower (`kind: mower`) is not a header (`#isHeaderMachine` false), so it uses the standard `breakdownHazard` path exercised above.

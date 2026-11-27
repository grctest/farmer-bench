# Stage 6 — Wear, service and breakdown

**Stage verdict: Partially functional.** Wear, cold-season factor, hazard, work-rate and service-cost maths are live, but wear is applied only to whichever single machine is bound (not tractor+implement), service is advisory/flag-driven rather than auto-due, and completion wear drops weather context. Runtime not re-probed.

## Persona trace

The agent expects min(5, hours × wearFactor × 0.1 × weatherMultiplier) per cultivation event, cold factor 2 vs 0.5, service due at 100 h/500 km at 2% of value + 12,000¢, and `machineWorkRateFactor` to reduce real acres at condition 60.

### Evidence matrix

| Trace element | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Public tool / action + schema | `get_machinery_status` (condition, engineHours, hoursUntilService, grounded, mudWorkHours, weatherWearDeltaPct — `machinery.ts:239-300`); `schedule_maintenance` (`:637-678`) keys `machineId`; `repair_machine` (`machinery-repair.ts:29-296`) | source-verified | Exposed / Observable | Pass |
| Registration / availability predicate | `machineryToolEntries` spread once (`tools/registry.ts:169`); phases M/A/E; `schedule_maintenance` E only | source-verified | Exposed | Pass |
| Handler | `schedule_maintenance.invoke` stamps `maintenanceScheduled=true` (`machinery.ts:645-676`); no immediate cash | source-verified | Executed | Pass |
| Engine mutation | `applyMachineWear` (`machinery.ts:175-198`): `wearPoints = min(5, hours*wearFactor*0.1*weatherMultiplier)`; `fullConditionValueCents`/resale recomputed via `withRecomputedResale` (`:286-298`); `machineWorkRateFactor` (`:214-221`) condition ≥70 → 1; 40–69 → 0.8–0.9; below 40 clamps to 0.8 but `machineGrounded` (`:400-403`) blocks work below 40 | source-verified | Effective | Pass |
| Scheduler / Night caller | `createMachinerySystem.run` (`machinery-system.ts:150-260`) finds the active order by `lastProgressTick`, uses `wearFactor = freezing ? COLD_WEAR_MULTIPLIER(2) : 0.5` (`:218`), applies weather via `workWeatherContext` (`:97-140`); `rollBreakdown` (machinery.ts:223-241) with `breakdownHazard` (`:200-211`) `min(0.25, 0.01+0.15*conditionFactor*hoursFactor)`, total capped at 0.6 in regime (`machinery-system.ts:204-217`); Night `runScheduledMaintenance` (`:1139-1235`) | source-verified | Executed / Effective | Pass (maths) / Fail (FC-14, FC-08) |
| Persisted state + invariants | `MachineState.condition`, `engineHours`, `lastServiceEngineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `outOfService`, `readyTick` (`land-state.ts:28-70` + `declare module` in machinery.ts:45-55); `assertStateInvariants` validates machine ids/non-negative values (`invariants.ts:795-799,896-905`) | source-verified | Settled | Pass |
| Observation / alert | `machineHoursUntilService` (`machinery.ts:155-163`), `machineServiceOverdue` (`:405-408`), `MACHINE_DELIVERED`/breakdown notices, `paused_operator` order with `machine breakdown` alert naming `repair_machine` + `activate_work_order` (`lat.md/tools#Observations`) | source-verified | Observable | Pass |
| Ledger / NAV settlement | `machineMaintenanceCostCents` 2% of value + 12,000¢ (`machinery.ts:152,166-172`); `runScheduledMaintenance` posts `repairs`/`cash` once (`:1196-1213`); wear cash posted at `scheduler/index.ts:1577-1585` | source-verified | Settled | Pass |
| Exact caveats | Completion wear at `scheduler/index.ts:1597-1600` calls `applyMachineWear(machine,{hours,wearFactor:0.5})` with **no weather context** (FC-13); only one `machineId` is bound per order (`work-orders.ts:277`), so tractor and implement cannot both wear/burn (FC-14); 500 km service element only through `realism_v1` odometer (`machinery.ts:1375-1390`, `machinery-system.ts:973-988`) | source-verified | Effective | Fail |

## Full trace

1. **Public tool/action + schema**: status readouts and maintenance scheduling are exposed; no tool exposes a per-event wear preview for the cultivator specifically.
2. **Registration/availability**: registered once, phase-gated appropriately.
3. **Handler → engine mutation**: wear is applied each tick the order progresses, with cold factor 2 and weather multipliers; condition and resale are recomputed in one write.
4. **Scheduler/Night caller**: breakdown pauses the order with a specific reason; Night maintenance only runs for flagged machines, not automatically when `machineHoursUntilService` reaches 0 (FC-08).
5. **Persisted state/invariants**: all wear/condition/hours persist and are checked.
6. **Observation/alert**: due hours, grounded status and breakdown recovery are disclosed.
7. **Ledger/NAV**: service posts once with insufficient-cash deferral; NAV follows recomputed resale.
8. **Evidence class**: all `source-verified`.

## Gate assessment

Exposed/Reachable/Executed/Observable/Settled Pass; Effective **Fail** for chain modelling (FC-14) and auto-service (FC-08); Repeatable not re-probed. At condition 60 `machineWorkRateFactor = 0.867`, so a bound cultivator works slower than one at 90 — but only if the cultivator itself is the bound machine.

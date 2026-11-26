# Stage 6 — Wear, service and breakdown

**Stage verdict: Fully functional (generic machinery support).** The exact service, maintenance-cost, hazard and downtime mechanics are live in the Night machinery pass and are applied to the pivot whenever it is bound to a progressed work order. The 500 km element is tracked only for realism-v1 odometer machines, not for the pivot's standard-run hours [S].

## Evidence matrix

| Claim | Evidence class | Source / symbol | Result |
|---|---|---|---|
| Service at 100 engine-hours | source-verified | `machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:151`, `#machineHoursUntilService:156-163`; `machineServiceOverdue:406-408`; `observe-alerts.ts:717-727` | Pass |
| 500 km where applicable | source-verified | `machinery.ts#MACHINE_SERVICE_DISTANCE_KM:338`; `machinery-system.ts#applyMachineOdometer:973-988` gated `rulesetId==='realism_v1'` | Pass (N/A for standard pivot) |
| `machineMaintenanceCostCents` = 2% of value + 12,000¢ | source-verified | `machinery.ts:152-153,166-172`; Night `runScheduledMaintenance:1151-1164` | Pass |
| `breakdownHazard = min(.25, .01 + .15×((100-condition)/100)×min(1,hours/10))`, aggregate capped 0.6 | source-verified | `machinery.ts#breakdownHazard:201-211`; `machinery-system.ts:204-217` (`+neglect + coldRisk`, `Math.min(0.6, ...)`) | Pass |
| Breakdown sets `outOfService`, readiness 2 days (5 if condition<20), pauses bound orders | source-verified | `machinery-system.ts:219-248` (`readyTickAfterDays(clock.ticks, machine.condition<20?5:2)`), `:262-275` (`pauseWorkOrder(...,'machine breakdown')`) | Pass |
| `schedule_maintenance` is the actionable recovery | source-verified | `tools/registry/machinery.ts:636-678`; `runScheduledMaintenance` at Night (`:1139-1235`) | Pass |
| Wear requires an active progressed order | source-verified | `machinery-system.ts:160-167` — `hours <= 0` returns machine unchanged | Pass (conditional; noteworthy) |

## Full trace

- **Public tool/action + schema.** `schedule_maintenance` (`machinery`, `schedule_maintenance`, `E`, `registry/machinery.ts:636-645`), schema `#tools.schedule_maintenance` (`machineId`). `repair_machine` is stage 7. `get_machinery_status` reports `engineHours`, `hoursUntilService`, `maintenanceScheduled`, `grounded`, `outOfService`, `readyTick`.
- **Registration/availability.** One entry each; `schedule_maintenance` phase `E` only; `providerVisibleTools` keeps both.
- **Handler.** `schedule_maintenance` validates machine, rejects duplicates, stamps `maintenanceScheduled:true`, returns `costCents: machineMaintenanceCostCents(machine)` (`:645-675`).
- **Engine mutation.** Night: wear via `applyMachineWear` (`:232,249`), `outOfService`/`readyTick`/`partsStatus`/`workshopJobId` on breakdown (`:231-247`), `pauseWorkOrder` on bound orders (`:262-290`); `runScheduledMaintenance` restores condition, resets `lastServiceEngineHours`, posts `repairs`/`cash` (`:1151-1232`); `completeReadyRepairs` clears `outOfService` at ready tick (`:493-533`).
- **Scheduler/Night caller.** `createMachinerySystem.run` (`machinery-system.ts:144-376`) invoked by the system chain through `runTick` (`engine/tick.ts:80-106`); `clock.phase==='night'` gates scheduled maintenance/lay-up/cold exposure.
- **Persisted state + invariants.** `engineHours`, `lastServiceEngineHours`, `condition`, `outOfService`, `readyTick`, `maintenanceScheduled`, `odometerKm`; `assertStateInvariants` (`invariants.ts:462-465,795-803,896-903`).
- **Observation/alert.** `shop:due_service` deadline with `schedule_maintenance` (`observe-alerts.ts:717-727`); `MACHINE_BREAKDOWN` notice → `repair_machine` (`:1499`); paused order alert naming repair + activation (`lat.md/tools.md:24`).
- **Ledger/NAV settlement.** Scheduled maintenance posts `repairs` debit / `cash` credit once (`:1196-1213`); condition change recomputes resale via `withRecomputedResale`; NAV reads resale (`scoring.ts:461-462`).
- **Exact source symbols.** `engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS#MACHINE_SERVICE_DISTANCE_KM#machineHoursUntilService#machineServiceOverdue#machineMaintenanceCostCents#applyMachineWear#breakdownHazard#rollBreakdown#readyTickAfterDays#machineryNeglectUpliftPct`; `engine/machinery-system.ts#createMachinerySystem#runScheduledMaintenance#completeReadyRepairs#applyMachineOdometer`; `tools/registry/machinery.ts#schedule_maintenance`.

## Gate assessment

Exposed Pass · Reachable Pass (phase E) · Executed Pass · Effective Pass · Observable Pass · Settled Pass · Repeatable Pass.

## Finding links

None specific; caveat `IP-07` (no on-board regime means breakdown physics still run, but fuel/cold do not). All **source-verified**.

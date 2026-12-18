# Stage 6 — Wear, service and breakdown

**Stage verdict: Fully functional.** Service at 100 engine-hours or 500 km, condition-gain repair pricing floored at the NAV it restores, the capped breakdown hazard, 2/5-day readiness and paused-order recovery are all live at Night.

## Evidence matrix

| Check | Source symbol | Finding / evidence class |
|---|---|---|
| Service intervals | `machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS=100` (#237), `#machineHoursUntilService` (#240), `#MACHINE_SERVICE_DISTANCE_KM=500` (#657), `#machineServiceOverdue` (#747) (hours OR odometer) | Confirmed — `source-verified` |
| Maintenance price | `machinery.ts#machineMaintenanceCostCents` (#253) = `max(dealerRepairQuoteCents(conditionGain), navGain)` where `navGain = withRecomputedResale(machine,100).resaleValueCents − current` — floored at the NAV restored | Confirmed — `source-verified` |
| Night service | `machinery-system.ts#runScheduledMaintenance` (#2680, called at #673) posts the exact quote, resets `lastServiceEngineHours`/`odometerKm`, refuses partial posting on insufficient cash with `MAINTENANCE_DEFERRED` | Confirmed — `source-verified` |
| Breakdown hazard | `machinery.ts#breakdownHazard` (#301) = `min(.25, .01+.15×((100−condition)/100)×min(1,hours/10))`; `#machineBreakdownProbability` (#317) caps neglect+cold uplift at 0.6 | Confirmed — `source-verified` |
| Breakdown effect | `machinery-system.ts:476-510` sets `outOfService:true`, `readyTick = readyTickAfterDays(ticks, repairQuote.days)` (2 or 4 + parts delay), `repairTimeDays`, `partsStatus`, `workshopJobId`; `engine/machinery.ts#readyTickAfterDays` | Confirmed — `source-verified` |
| Paused orders + recovery | `scheduler/index.ts:1034` stamps `pausedReason:'machine breakdown'`; `observe-views.ts:4928-4929` publishes `repair_machine → activate_work_order`; `work-orders.ts#pausedWorkOrderIdsForMachine` persisted on the job and resumed by the Night completion pass | Confirmed — `source-verified` |
| Observable deadline | `get_machinery_status` publishes `hoursUntilService`, `dueInKm`, `readyTick`, `outOfService`, `maintenanceScheduled`; `SERVICE_DUE` notice names `schedule_maintenance` | Confirmed — `source-verified` |

## Complete trace

- **Public tool / schema.** `schedule_maintenance` (`registry/machinery.ts` order 1612, phase M/A/E) books service; `get_machinery_status` (order 43) reads clocks; `repair_machine` (stage 7) is the breakdown recovery.
- **Registration / availability.** Each registered once; no placeholder; `schedule_maintenance` gated by machine presence and serviceable state.
- **Handler → engine mutation.** `schedule_maintenance` stamps `maintenanceScheduled`; Night `runScheduledMaintenance` → `repairMachine(machine, 100−condition, 0)` → `applyEffects` balanced posting → clock resets. Breakdown path → `rollBreakdown`/`machineRepairQuote` → `outOfService`/`readyTick`.
- **Scheduler / Night caller.** `createMachinerySystem.run` assembles `machinery` system in every tick (`systems.ts#createStandardSystems`), calls `runScheduledMaintenance` at Night (`machinery-system.ts:673`), rolls breakdowns from `uniform(seed,'machinery',...)`.
- **Persisted state / invariants.** `machine.condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `repairResumeWorkOrderIds`, `maintenanceScheduled`, `resaleValueCents`; `state/invariants.ts` unique bound machine/operator (#1441), non-negative sweeps.
- **Observation / alert.** `SERVICE_DUE`, `MAINTENANCE_DEFERRED`, raw material-action recovery alert on machine breakdown (prompt `providers/prompt.ts:149`), `get_machinery_status` readouts.
- **Ledger / NAV settlement.** One `repairs`/`cash` service posting at the published quote; `withRecomputedResale` keeps NAV consistent with condition; `postLedgerEntry`/once-keys prevent double-posting.
- **Exact source symbols.** `machinery.ts#machineHoursUntilService`, `#machineMaintenanceCostCents`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineServiceOverdue`, `#readyTickAfterDays`; `machinery-system.ts#runScheduledMaintenance`, `#createMachinerySystem`.

No open findings. The missed-window crop consequence is real: a paused spray order holds through `MACHINE_HOLD_DAYS`/`AUTO_CANCEL_PAUSED_DAYS` and only resumes via `repair_machine` + `activate_work_order` (`source-verified`).

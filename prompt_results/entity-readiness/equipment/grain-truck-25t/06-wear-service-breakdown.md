# Stage 6 — Wear, service and breakdown

**Stage verdict: Fully functional**
Evidence: **source-verified**. No runtime probe.

## Evidence matrix

| # | Claim | Exact source symbol | Result | Class |
|---|---|---|---|---|
| 6.1 | Service triggers at 100 engine-hours or 500 km | `machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS=100#237`, `#machineHoursUntilService#240-247`, `#MACHINE_SERVICE_DISTANCE_KM=500#657`, `#machineServiceOverdue#747-755`; `machinery-system.ts#applyMachineOdometer#2361-2386` | Pass | source-verified |
| 6.2 | `machineMaintenanceCostCents` charges condition-gain repair quote floored at restored NAV | `machinery.ts#machineMaintenanceCostCents#253-262` = `max(dealerRepairQuoteCents, navGain)` | Pass | source-verified |
| 6.3 | `breakdownHazard = min(.25, .01 + .15 × ((100−condition)/100) × min(1, hours/10))` | `machinery.ts#breakdownHazard#301-311` | Pass | source-verified |
| 6.4 | Neglect/cold uplift capped at 0.6 | `machinery.ts#machineBreakdownProbability#317-335` (two `min(0.6, …)`) | Pass | source-verified |
| 6.5 | Breakdown on a loaded haul sets `outOfService` + ready tick and pauses bound order | `machinery-system.ts#484-510` (`outOfService`, `readyTick: readyTickAfterDays(ticks, repairQuote.days)`), `#553-570` pauses order; `repair_machine` recovery | Pass (day count differs from prose — TR-BREAKDOWN-READY) | source-verified |
| 6.6 | `schedule_maintenance` is the actionable recovery with a real Night debit | `tools/registry/machinery.ts#schedule_maintenance#1612-1675` (`SERVICE_NOT_DUE` guard, `machineMaintenanceCostCents` quote); `machinery-system.ts#runScheduledMaintenance#2680-2760` | Pass | source-verified |

## Complete trace

- **Public tool / action + schema.** `schedule_maintenance` (`machinery`, `schedule_maintenance`, `E`, generated closed schema `machineId`); `repair_machine` (`machinery`, `repair`, `M/A/E`, declared TypeBox schema `machineId`, `vendor`, `express`, `workerId`, `conditionGain`); `get_machinery_status` (`machinery`, `status`, `*`).
- **Registration and availability.** Each single-registered; `schedule_maintenance` is in the evening phase so Night can service; `repair_machine` available `M/A/E`; both require an existing machine and return `UNKNOWN_MACHINE` otherwise.
- **Handler.** `schedule_maintenance#1618-1674` refuses duplicate or not-due service and stamps `maintenanceScheduled: true`, disclosing `costCents` and `scheduledFor: 'night'`. `repair_machine` (`machinery-repair.ts#57-497`) quotes via `machineRepairQuote`, asserts invariants, posts once.
- **Engine mutation.** `applyMachineWear#265-295` reduces condition and recomputes resale; `machineBreakdownProbability#317-335` composes base hazard with ledger neglect uplift and cold risk; on a roll, `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId` are stamped (`machinery-system.ts#496-509`); `applyMachineOdometer` advances the 500 km clock every phase.
- **Scheduler / Night caller.** `createMachinerySystem` runs the wear/breakdown pass each tick (`machinery-system.ts#273-529`), `runScheduledMaintenance` at Night (`#673`), then lay-up/cold exposure (`#676-683`); paused orders resume via `repairResumeWorkOrderIds` per `lat.md/machinery-labor.md#Machinery wear`.
- **Persisted state and invariants.** `machine.condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `maintenanceScheduled`, `repairResumeWorkOrderIds`; `assertStateInvariants` post-invoke and post-tick; repair handler asserts invariants on next state (`machinery-repair.ts#463`).
- **Observation / alert.** `get_machinery_status#694-726` publishes `hoursUntilService`, `dueInHours`, `odometerKm`, `dueInKm`, `outOfService`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds`; `MACHINE_GROUNDED` and breakdown notices name `repair_machine`/`schedule_maintenance` (`machinery-system.ts#640-661`).
- **Ledger / NAV settlement.** Night service posts the maintenance quote (`runScheduledMaintenance#2680+`) using `machineMaintenanceCostCents`, floored at NAV uplift so service cannot mint NAV (`machinery.ts#253-262`); repairs post `parts + labour` once (stage 7). Condition writes recompute NAV through `withRecomputedResale`.
- **Exact source symbols.** `engine/machinery.ts#237-262, #265-335, #375-382, #561-574, #657, #747-755, #2177-2190`; `engine/machinery-system.ts#273-529, #640-661, #669-683, #2361-2386, #2680-2760`; `tools/registry/machinery.ts#1612-1675`; `tools/registry/machinery-repair.ts#57-497`; `engine/state/invariants.ts#934-940, #1568-1577`.
- **Evidence class.** source-verified.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable ✓ · Settled ✓ · Repeatable ✓ (source-level). TR-BREAKDOWN-READY records the difference between the published 2/5-day readiness prose and the actual `repairDowntimeDays`-derived ready tick.

Back to the [pack index](README.md).

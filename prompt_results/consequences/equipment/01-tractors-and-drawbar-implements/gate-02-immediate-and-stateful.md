# Gate 2 - Immediate and stateful

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`,
`pragmatist`, 365 days. Seeds `2`/`3` not executed. No probe authorized.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `start_work_order` (till / transport_machine), `activate_work_order`, `configure_machine`, `calibrate_equipment`, `clean_implement`, `refuel`, `lay_up_machine`, `repair_machine`, `schedule_maintenance`, `manage_shop`, auction/sale tools. |
| Registration/availability predicate | Registered machinery/scheduler entries; phase `M/A/E` (status `*`); binding gated by `machineCapabilityVerdict`. |
| Handler | `tools/registry/machinery*.ts`, `registry/scheduler.ts`, `registry-work-orders.ts`, `registry-work-order-activation.ts`. |
| Engine mutation | `machinery-system.ts#createMachinerySystem`: `applyMachineWear` (condition, engineHours), `fuelBurnAgainstReserve` (fuelTankL), breakdown write (outOfService, readyTick, partsStatus, workshopJobId), `applyMachineFireDamage`, `applyMachineColdExposure`; `crop-operations.ts#applyFieldOperationCompletion` (field compaction, residue, seedbed, deepCompaction, rootingDepth, lastTillageDay); `scheduler/work-orders.ts#pauseWorkOrder` (status, pausedReason, pausedDay/YearIndex); `machinery-logistics.ts#calibrateToolEntry` (calibrationDays). |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem`; `machinery-system.ts#createMachinerySystem` runs every phase and its Night sub-passes. |
| Persisted state | Machine condition/fuel/outOfService/readyTick/calibrationDays/layUp*; field tillage seams; work-order status/reason; ledger account balances. |
| Observation/alert | `get_machinery_status` + notices (`MACHINE_GROUNDED`, `IMPLEMENT_STRUCTURAL_BREAK`, `FUEL_RESERVE_LOW`, `MACHINE_FIRE`, `MACHINE_COLD_EXPOSURE`, calibration notices); work-order tail alerts. |
| Recovery action | `repair_machine`, `schedule_maintenance`, `calibrate_equipment`, `refuel`, `resume_work_order`. |
| Buyer/disposal gate | Sale/auction reads post-mutation condition and hours. |
| Ledger/NAV settlement | `postLedgerEntry`/`postOnceKeyedLedgerEntry`; `computeNav` prices the mutated `resaleValueCents`. |
| Exact source symbol | `machinery-system.ts#createMachinerySystem`; `crop-operations.ts#applyFieldOperationCompletion`; `scheduler/work-orders.ts#pauseWorkOrder`. |
| Evidence class | source-verified |

## Required proof

First material effects are state writes, not notices:

- Wear: `applyMachineWear` returns `{...withRecomputedResale(machine, condition), engineHours}` plus `mudWorkHours`/`weatherWearDeltaPct` when weather multiplies. `withRecomputedResale` is the single condition writer that also re-prices resale, so NAV moves with the same write.
- Fuel: the Night pass writes `fuelTankL: fuelDraw.tankAfterL`; a dry draw writes the drained tank and pauses the order with reason `machine refuel - tank dry`.
- Breakdown: sets `outOfService: true`, `readyTick`, `repairTimeDays`, `partsStatus`, `workshopJobId`, and pauses the order (`machine breakdown`).
- Structural implement break: adds `IMPLEMENT_STRUCTURAL_BREAK` and pauses the order; the implement is the one that took the roll (`tillageKind` `till_soil`/`deep_till`, `!isPowerUnit`).
- Fire: `applyMachineFireDamage` writes condition loss, `outOfService`, `readyTick`, `workshopJobId`, `lastFireEventId`; `settleMachineFireLoss` posts the loss once.
- Tillage soil: the till branch of `applyFieldOperationCompletion` writes `compaction`, `deepCompaction`, `rootingDepthCm`, `residueKgHa`, `weedSeedbank`, `phosphorusStratification`, `lastTillageYearIndex`, `lastTillageDay` and the seedbed stamp.
- Calibration: `calibrationDays[kind] = dayOrdinal(...)`.
- Service: `runScheduledMaintenance` heals to condition 100, writes `lastServiceEngineHours`, `odometerKm: 0`, `maintenanceScheduled: false`, and posts `repairs`/`cash`.

Negative check: a helper/constant alone is not counted. `foulingFuelUpliftPct`
and `foulingWearUpliftPct` never reach this list because no caller consumes
them (F-01-09); `MACHINE_SPILL_ALERT_CODE` never fires because no caller writes
`machine.spill` (F-01-05).

## Verdict: PASS (source-verified)

Every audited trigger that is reachable produces a persisted state write before
(or with) its notice. The unreachable seams are recorded under gate 1, not
counted here.

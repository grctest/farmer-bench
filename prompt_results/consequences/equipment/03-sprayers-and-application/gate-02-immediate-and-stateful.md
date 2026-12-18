# Gate 2 - Immediate and stateful

Evidence class: **source-verified**. Runtime not probed.

## Trace

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `spray_field` (`field-work.ts#fieldWorkToolEntries` order 15); `activate_work_order` (`scheduler.ts#schedulerToolEntries` order 12); `manage_sprayer` (`sprayer-hygiene.ts#sprayerHygieneToolEntries` order 93.1); `calibrate_equipment` (order 69); `contain_spill` (order 59) |
| Registration/availability predicate | `availableToolsForState` (phase `M/A/E`); spray activation additionally requires `sprayer_applicator` + `wps_handler` certifications and the `spray_hand` specialty for non-owner operators (`registry-work-order-activation.ts` lines 367-455) |
| Handler | `registry-work-orders.ts#createSprayWorkOrder`; `registry-work-order-activation.ts#activateOperationWorkOrder`; `registry/sprayer-hygiene.ts` |
| Engine mutation | Booking writes the work order and its `spray_field` effect (product, rate, setup, `sprayerMachineId`, overrides). Activation binds machine/operator and stamps REI consequences on override. Completion runs `crop-operations.ts#applySprayWorkOrder`, which consumes inventory, posts the ledger, and rewrites the field record. `manage_sprayer` writes the hygiene seam; `calibrate_equipment` writes `machine.calibrationDays`; `contain_spill` writes `extendedSystems.waste.spills` and posts a duty. |
| Scheduler/Night caller | `createSchedulerSystem`; `machinery-system.ts#createMachinerySystem` |
| Persisted state | See the state row in Gate 1. The first material writes are: booking -> `workOrders[]` + effect; activation -> `machineId`/`operatorId`/status and (on REI override) `compliance.violations[]` + worker fatigue + notice; completion -> `inventory`, `ledger`, `finance.cashCents`, field stamps, `sprayerHygiene` |
| Observation/alert | Tool result codes (`UNCLEANED_CHANGEOVER`, `LABEL_VIOLATION`, `RESISTANCE_LIMIT`, `BELOW_ACTION_THRESHOLD`, `DUPLICATE_SPRAY`, `TANK_MIX_INCOMPATIBLE`, `EXPIRED_STOCK`, `QUEUED`, `SAFETY_BLOCK`); notices `SPRAYER_UNCALIBRATED`, `SPRAY_DRIFT_COMPLAINT`, `EXPIRED_STOCK_APPLIED`, `REI_OVERRIDE_ILLNESS`, `SPRAY_STOP_BREACH`, `MACHINE_BREAKDOWN`, `MACHINE_FIRE`, `SPRAYER_BOOM_DRAINED`, `MACHINE_COLD_EXPOSURE` |
| Recovery action | `manage_sprayer clean/rinsate`, `calibrate_equipment`, `repair_machine`, `lay_up_machine`, `activate_work_order` after repair |
| Buyer/disposal gate | `sprayResidueRefusal` (no caller); `market-sale-paths.ts#saleRefusalFor`; `food-safety.ts#sharedOutletLotBlock`; `machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | `crop-operations.ts` posts `crop_protection` debit / `inventory` credit (plus cash for the standing delta); `sprayer-hygiene.ts#pay` posts `crop_protection`/`cash`; `machinery-system.ts` posts calibration waste and fire loss; `compliance-night.ts#inspectionLotteryNight` posts fines; `scoring.ts#computeNav` reads `machine.resaleValueCents` and lot value |
| Exact source symbol | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`; `src/farmbench/engine/sprayer-hygiene.ts#recordSprayResidue` |
| Evidence class | source-verified |

## First material mutation per trigger

| Trigger | First persisted mutation | Where |
|---|---|---|
| Book a legal spray | Work order + `spray_field` effect | `registry-work-orders.ts#createOperationWorkOrder` |
| Book an unclean changeover | Refused before any order exists (`UNCLEANED_CHANGEOVER`) | `createSprayWorkOrder` lines 2026-2035 |
| Override the changeover | Effect carries `uncleanOverride`; at completion a bounded contamination debit is written | `crop-operations.ts` lines 1361-1370; `sprayer-hygiene.ts#recordContamination` |
| Complete a spray | Inventory L removed, lot value credited, `crop_protection` debited; field `sprayRateByProduct`, `rei`, plant-back, carryover, damage and seedbank rewritten; residue written on a registered machine | `crop-operations.ts` lines 893-1215, 1339-1380 |
| Enter a field inside REI with supervisor override | `spray_label` violation + fatigue/morale/injury consequence + notice | `registry-work-order-activation.ts` lines 729-810 |
| Harvest inside PHI | Lot grade forced to `sample` and `spray_label` violation recorded | `crop-completion-harvest.ts` lines 861-885, 1446-1447, 1773-1777 |
| Uncalibrated spray | Night posts over-application waste and stamps `overapplyPct`/`overlapPct` | `machinery-system.ts#applyCalibrationConsequences` |
| Machine breakdown | Machine `outOfService`, `readyTick`, work order `paused_operator` | `machinery-system.ts` lines 484-570 |
| Freezing night, unstored | Machine condition/resale loss, capped 6 nights/year | `machinery-system.ts#applyMachineColdExposure` |
| Machine fire | Condition loss, `outOfService`/`readyTick`, once-keyed loss and cleanup | `machinery.ts#applyMachineFireDamage`; `machinery-system.ts#settleMachineFireLoss` |
| Generic waste spill | `extendedSystems.waste.spills[]` record; containment charges a duty | `operations.ts` `record_spill`/`contain_spill` |

## Required proof

The first material effect changes persisted sprayer/product/field/crop/
neighbour/worker/water/waste/liability state: **partially verified**. Sprayer,
product, field, crop, neighbour, worker, waste and liability all have at least
one persisted writer. No water-body state exists to mutate:
`src/farmbench/engine/infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE` is
`'farm_only'` and explicitly scopes out `neighbours`, `water_bodies` and
`shared_crew` for soil/water spread; drift reaches a water-body neighbour only
as a complaint/standing record.

**Verdict: Fully functional** for the reachable spray pass (every accepted
call changes durable state). The machine/boom spill path is unreachable, so it
is covered under Gate 1 rather than counted here.

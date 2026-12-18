# Gate 1 - Triggerable and reachable

Evidence class: **source-verified** unless a row says otherwise. Runtime was
not probed.

## Trace

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `spray_field` (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, order 15, phase `M/A/E`, schema via `schemaWithExtraArgs`); `manage_sprayer` (`src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`, order 93.1, `M/A/E`; actions register/clean/rinsate/notify/inventory/residue_test/status); `calibrate_equipment` (`src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, order 69); `lay_up_machine` (`#layUpToolEntry`, order 72.8); `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, order 46); `sell_machine` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, order 45); auction entries 45.5-45.7; `pledge_collateral` (`src/farmbench/tools/registry/finance-credit.ts`, order 21.8); `start_work_order` (10) and `activate_work_order` (12) in `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`; `record_spill` (58) and `contain_spill` (59) in `src/farmbench/tools/registry/operations.ts#operationsToolEntries`; `hire_contractor` (`src/farmbench/tools/registry/machinery/hire-contractor.ts`) |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase, `prerequisite` domain and farm state. None of the spray entries declares a prerequisite domain, so they are visible from the opening in their phases. The self-propelled sprayer additionally passes `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (T2/T3 needs `equipment_training` on an employed hand or `operatorQualifiedTiers`). |
| Handler | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`; `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#layUpToolEntry` |
| Engine mutation | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` (and `#applySprayWorkOrderCore`); `src/farmbench/engine/sprayer-hygiene.ts#recordSprayResidue`, `#recordContamination`, `#cleanSprayer`, `#disposeRinsate`, `#inventoryPesticide`, `#notifyPollinators`; `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (runs before machinery) can settle `applyCropWorkOrderCompletion`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem` runs `applyCalibrationConsequences` (all phases), and at Night `applyMachineLayUp`, `applyMachineColdExposure`, `settleMachineSpills`, `settleMachineFireLoss`, `runScheduledMaintenance` |
| Persisted state | `extendedSystems.sprayerHygiene` (`machines`, `rinsate`, `notices`, `storage`, `boomSpills`, `contaminationByField`, `contaminationByMachine`); field `sprayRateByProduct`, `rei`, `plantBack*`, `herbicideCarryover`, `sprayDamage`, `weedResistance`, `weedSeedbank`; work orders and `effectData`; inventory; notices; `extendedSystems.compliance.violations`; machine condition/resale/outOfService/readyTick/spill/layUp |
| Observation/alert | `src/farmbench/engine/observe-views.ts#sprayerHygieneAlerts` merged into the alert fan-in; `get_notices`/`get_observation`; `get_machinery_status`; `manage_sprayer action=status`; `get_field_status`; `get_spray_stop_status`; `get_crop_protection_label`; `get_work_order_resume` |
| Recovery action | `manage_sprayer clean` (4,000c), `manage_sprayer rinsate` (legal 1,500c), `calibrate_equipment`, `repair_machine`, `manage_shop`, `lay_up_machine`/`unlay_machine`, `hire_contractor`, `buy_machine`/`lease_machine`, `contain_spill` |
| Buyer/disposal gate | `src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal` exists but is called by no outlet (see Gate 8); crop outlets use `src/farmbench/engine/market-sale-paths.ts#saleRefusalFor` and the shared `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`; machine sale uses `#machineSaleQuoteCents` |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`, `#payOrAccrue`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav` |
| Exact source symbol | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`; `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`; `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason` |
| Evidence class | source-verified |

## Reachability ledger

| Seam | Reachable from a fresh run? | Evidence |
|---|---|---|
| `spray_field` booking, activation, completion | Yes | `field-work.ts` order 15 -> `createSprayWorkOrder` -> scheduler completion -> `applySprayWorkOrder` |
| Changeover refusal / override + contamination | Yes, but only for a machine registered through `manage_sprayer register` | `registry-work-orders.ts#createSprayWorkOrder` lines 2023-2035; `crop-operations.ts` lines 1361-1370 |
| Residue record on spray completion | Yes, only for a registered machine | `src/farmbench/engine/sprayer-hygiene.ts#recordSprayResidue` returns state unchanged when not registered |
| Cleanout, legal/illegal rinsate, storage, pollinator notice | Yes | `manage_sprayer` actions |
| Calibration debit and Night waste posting | Yes | `machinery-system.ts#applyCalibrationConsequences` line 665 |
| Breakdown -> pause -> repair -> resume | Yes | `machinery-system.ts` lines 476-570, 1050-1099; `repair_machine` |
| Freeze exposure / lay-up | Yes | `machinery-system.ts#applyMachineColdExposure`, `#applyMachineLayUp` |
| Machine fire | Yes (Night roll) | `machinery-system.ts#rollMachineFireIgnition` (2% annual per worked machine-year) |
| Generic waste spill record/contain | Yes | `operations.ts` `record_spill` (58), `contain_spill` (59) |
| `recordMachineSpill` / `containMachineSpill` -> `settleMachineSpills` | **No** - no caller writes `machine.spill` | only the definition in `src/farmbench/engine/machinery.ts`; `settleMachineSpills` is private in `machinery-system.ts` |
| `recordBoomSpill` / `containBoomSpill` / `boomSpillContained` | **No** | only definitions in `src/farmbench/engine/sprayer-hygiene.ts` |
| `sprayResidueRefusal` | **No** | only the definition; no outlet calls it |
| `tankMixAntagonismEfficacyFactor` | **No** | only the definition in `application-constraints.ts` |
| `sprayRainWashoffFactor` | **No** | only the definition in `crop-interventions.ts` |
| `reiEntryOutcome` | **No** (the REI gate is `reiEntryBlocked` + `reiOverrideConsequence` in activation) | `registry-work-order-activation.ts` lines 729-810 |
| `lotIdIsExpiredStock` | **No** (the spray path inlines an id check) | `registry-work-orders.ts` line 2181 |

## Required proof

- Both sprayers reach the same registration -> booking -> activation ->
  completion -> Night seams: **source-verified** through the shared
  `machineCapabilityVerdict` and `applySprayWorkOrder`; the pull-type is the
  opening fleet unit, the self-propelled is acquired (35-day lead) or leased.
- Every omission/delay/contamination/drift/REI/failure/spill is reachable:
  **refuted for spill and boom-spill** as listed above; the rest are
  reachable.
- `transport_machine` for the self-propelled is reachable through the generic
  `start_work_order` operation path (no dedicated tool entry).

**Verdict: Partially functional.** The application chain is reachable; the
spill/boom-spill seams and the residue refusal are registered code with no
live entry point.

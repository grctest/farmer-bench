# Gate 1 - Triggerable and reachable

Can public planting/configuration/maintenance/Night paths reach every omission, delay, wrong
setup, contamination and failure for all three planters?

## Trace record

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (order 11, phase `*`), `activate_work_order`, `configure_machine` (47.5), `calibrate_equipment` (69, kind `planter`), `clean_implement` (69.5), `repair_machine` (46), `schedule_maintenance` (47, phase E), `lay_up_machine`/`unlay_machine`/`draw_machine_from_layup` (72.8/72.85/72.86), `order_input`, `buy_machine`/`lease_machine`, `sell_machine`, `list_machine_auction`/`settle_machine_auction`/`relist_machine_auction` **[source-verified]** (`src/farmbench/tools/registry/*`, `tools/registry-work-order-planting.ts`) |
| Registration/availability predicate | phase gate plus `availableToolsForState`; binding by `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (plant capability, planter `crop_scope`, `required_power_hp`, delivery, grounding, service, lay-up, lease expiry); attach by `tools/registry-work-order-activation.ts#resolveMachineBinding` |
| Handler | `tools/registry/field-work.ts#fieldWorkToolEntries` -> `tools/registry-work-order-planting.ts#createPlantingWorkOrder` / `#createZonedPlantingWorkOrder`; `tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#cleanImplementToolEntry`; `tools/registry/machinery-repair.ts#repairToolEntries` |
| Engine mutation | `engine/crop-completion.ts#applyCropWorkOrderCompletion` -> `#applyPlantCompletion`; `engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `engine/crop-operations.ts#compactionAfterPass`; `engine/machinery-system.ts#applyCalibrationConsequences`; `engine/machinery.ts#applyMachineWear` |
| Scheduler/Night caller | `engine/scheduler/index.ts#createSchedulerSystem` (dispatch, completion settlement, `machineWorkRateFactor`); `engine/machinery-system.ts#createMachinerySystem` (wear, breakdown, service, fire, spill, cold, lay-up, calibration notices) |
| Persisted state | `FieldState.cropStand` (populationFactor, seedQuality, planting fitness, yieldPotentialPerAcre), `field.compaction`, seed-lot inventory, `MachineState.calibrationDays`, condition, engineHours, `WorkOrderEffectData` (seed terms, plate/meter/depth/downforce/weight), `extendedSystems.inputMarketSeedConsumption.workOrderIds` |
| Observation/alert | planting-window deadlines (`tools/work-order-planning.ts#plantingWindowDeadlines`), `PLANTER_UNCALIBRATED`, `SERVICE_DUE`, `MACHINE_GROUNDED`, `SEED_INVENTORY_SHORTAGE`, crust/replant alerts (`engine/observe-alerts.ts`) |
| Recovery action | `calibrate_equipment`, `repair_machine`, `schedule_maintenance`, `clean_implement`, `refuel`, replant via `plant_field` (`replant: true`), `order_input`, `lay_up_machine`, `activate_work_order` |
| Buyer/disposal gate | harvested lot grade/price (`engine/market-sale-paths.ts#settledLotPriceCents`); planter `sell_machine`/auction with `engine/lender.ts#lienSaleGuard` and in-use guard |
| Ledger/NAV settlement | seed expense at first bind (`engine/input-market.ts#consumeSeedInventoryForPlantOrder`), fuel/repair/cleanout postings, growing-crop NAV (`engine/crop-valuation.ts#growingCropValueCents`), machinery NAV (`engine/scoring.ts#computeNav`) |
| Exact source symbol | `engine/crop-completion.ts#applyPlantCompletion`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `engine/machinery-system.ts#applyCalibrationConsequences` |
| Evidence class | source-verified |

## Per-planter reachability

| Path | `planter_8row` | `planter_16row` | `potato_planter_4row` |
|---|---|---|---|
| Plant order | yes, opening fleet | yes once bought/leased; 21 d lead; T2 cert required (`engine/equipment-acquisition.ts#machineTierAllowedFor`) | yes once bought/leased; 28 d lead; T2 cert; `crop_scope ["potato"]` enforced by `machineCapabilityVerdict` `CROP_SCOPE_MISMATCH` |
| Bind power unit | 75 hp tractor (opening) | 150 hp tractor (opening) | 150 hp tractor (opening) |
| Underpowered refusal | yes, power < 75 | yes, power < 150 | yes, power < 150 |
| No calibration | yes - missing stamp is overdue from day one (`engine/calibration.ts#calibrationOverdue`) | same | same |
| Calibration routine | yes - `calibrationKindsForMachine` maps kind `planter` to `['planter']` | same | same |
| Wrong plate/meter | yes - `PLATE_MISMATCH`/`METER_MISMATCH` from order args | same | same |
| Wet/cold misuse | yes - trafficability refusal, frost gate, cold-seedbed zero-yield, compaction | same | same |
| Seed-lot contamination | read at establishment only; no writer | same | same |
| Breakdown | yes - planter is a machine with condition/hours | same | same |
| Fire | yes - Night per-machine ignition roll | same | same |
| Machine spill | **no producer** - `recordMachineSpill` has no caller | same | same |
| Lay-up / winter | yes - `lay_up_machine`, automatic Night lay-up, cold exposure | same | same |
| Sale/auction | yes - engine quote, lien, in-use | same | same |

## Gate-specific proof

- Omission (skip calibration): reachable; the 12% population thinning is read in
  `crop-completion.ts#applyPlantCompletion` from `calibrationSource.calibrationDays?.['planter']`.
- Delay (late planting): reachable; `calibratedPlantingYieldFactor` and
  `finalPlantingCoverage` price lateness and void cover.
- Wrong setup (underpowered / wrong crop / missing attach): reachable and refused before
  dispatch.
- Contamination: only the tender-cleanout path is reachable
  (`TENDER_CLEANOUT_REQUIRED`, 0.97 establishment and +0.05 weed seedbank on
  `tenderCleanoutVerified: false`). The persisted seed-lot contamination stamp is not
  writable anywhere in `src/farmbench`.
- Failure: planter-level breakdown, fire and service blocks are reachable; row-unit,
  meter, hydraulic and drive component failures are not separately modeled.

**Verdict: Partially functional.** Every planter reaches planting, calibration, wear,
breakdown, service, fire, lay-up and sale. Contamination-buyer refusal, component-specific
failure and machine spills are not reachable through shipped callers.

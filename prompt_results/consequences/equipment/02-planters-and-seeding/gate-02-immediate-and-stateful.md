# Gate 2 — Immediate and stateful

**Gate verdict: PASS for stand/seed/compaction/wear/order state; FAIL for
contamination and cleaning (no state can be produced).**

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `plant_field`, `configure_machine`, `calibrate_equipment`, `activate_work_order`, `repair_machine`, `schedule_maintenance`, `sell_machine` |
| Registration / availability | [[src/farmbench/tools/registry/field-work.ts]] (`plant_field`), [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]] |
| Handler | [[src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder]] |
| Engine mutation | [[src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion]] → `applyPlantCompletion`; [[src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor]] |
| Scheduler/Night caller | [[src/farmbench/engine/scheduler/index.ts#createSchedulerSystem]] (seed settle at dispatch, completion hooks), [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] |
| Persisted state | `FieldState.cropStand` (population factor, seed quality, planting fitness, yield potential), `FieldState.compaction`, `MachineState.condition/engineHours/odometerKm/calibrationDays`, `WorkOrderState.status/effectData.seedSettled`, seed inventory lots, `extendedSystems.inputMarketSeedConsumption.workOrderIds` |
| Observation / alert | `PLANTER_UNCALIBRATED`, `SEED_INVENTORY_SHORTAGE`, `TENDER_CLEANOUT_REQUIRED`, `REPLANT_REQUIRED`, `FROST_RISK`, `COLD_SEEDBED_ZERO_YIELD`, `POPULATION_OUT_OF_BAND` warnings |
| Recovery action | `calibrate_equipment`, `repair_machine`, `order_input`, replant via `plant_field {replant:true}`, `hire_contractor` |
| Buyer / disposal gate | [[src/farmbench/engine/machinery.ts#machineSaleQuoteCents]]; crop lot grade at harvest |
| Ledger / NAV | Seed expense at dispatch (`seed`/`inventory` or cash); work-order fuel/wear; crop stand in growing NAV ([[src/farmbench/engine/scoring.ts#computeNav]]) |
| Evidence class | source-verified |

## First persisted mutation

Planting completion writes a new `cropStand` whose `yieldPotentialPerAcre`
already includes planting date, late-insurance void factor, seed-lot
establishment, germination, planter population error, transplant health,
frost-failed stand, setup (plate/meter/precision meter/tender), seedbed
(depth/population/down-force/prepared seedbed), soil-class ceiling,
management-zone factor, compaction, and establishment bonuses. The field's
`compaction` is written in the same completion. Seed inventory is consumed
earlier, at dispatch, once per work-order id.

## Failures

- No public action writes `SeedLotState.contamination`.
- No public action writes planter `lastCleanoutDay`/`foulingPct`.

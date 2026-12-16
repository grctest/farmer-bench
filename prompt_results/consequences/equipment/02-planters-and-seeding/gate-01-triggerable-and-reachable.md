# Gate 1 - Triggerable and reachable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (`field-work.ts#fieldWorkToolEntries`, order 11), `create_planting_work_order`, `activate_work_order`, `configure_machine`, `calibrate_equipment` (kind `planter`), `repair_machine`, `clean_implement`, `refuel`, `lay_up_machine`, `order_input` |
| Registration/availability predicate | machinery/field_work domains; binding by `scheduler/machine-capability.ts#machineCapabilityVerdict` (planter capability, crop scope, hp, service, delivery, laid-up, fuel) |
| Handler | `tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `#createZonedPlantingWorkOrder`; `tools/registry/field-work.ts`; `machinery-logistics.ts#calibrateToolEntry` |
| Engine mutation | `crop-completion.ts#applyCropWorkOrderCompletion` -> `#applyPlantCompletion`; `crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `machinery-system.ts#applyCalibrationConsequences` |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem`; `machinery-system.ts#createMachinerySystem` |
| Persisted state | `FieldState.cropStand` (populationFactor, seedQuality, planting fitness), seed-lot inventory, `MachineState.calibrationDays.planter`, condition/hours, work-order effectData |
| Observation/alert | planting-window deadlines (`work-order-planning.ts#plantingWindowDeadlines`), `PLANTER_UNCALIBRATED`, `SEED_INVENTORY_SHORTAGE`, crust/replant alerts |
| Recovery action | recalibrate, replant, repair, buy seed |
| Buyer/disposal gate | harvested lot grade/price; planter resale |
| Ledger/NAV settlement | seed expense at first bind, repair/fuel postings, growing-crop NAV |
| Exact source symbol | `crop-completion.ts#applyCropWorkOrderCompletion`; `timing-curves.ts#calibratedPlantingYieldFactor` |
| Evidence class | source-verified |

**Verdict: PASS.** All three planters reach the same seams; the potato planter is additionally crop-scoped.

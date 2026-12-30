# Gate 4 — Propagating

Requirement: failure reaches tractor, seed supply, field zones, stand, later operations, workers, contractors and shared capacity through real callers.

## Trace tuple

| Spread link | Persisted coupling field | Live reader | Evidence |
|---|---|---|---|
| Planter → tractor | `WorkOrderState.powerUnitId`, `WorkOrderState.machineId`, `lastProgressTick`, `lastProgressHours` | `machinery-system.ts` burn/wear (`regimeFuelUplift`, breakdown for bound power unit); `operatorQualifiedForOperation` | source-verified |
| Planter → seed supply | `effectData.seedLotId`, `InventoryLotState` consumption in `postPlantingSeedExpense` | inventory filter, `seedLotEstablishmentFactor` | source-verified |
| Planter → field / zone | `FieldState.cropStand`, `FieldState.compaction`, `cropStand.zones[]` for zoned planting | `crop-completion.ts` harvest yield, `soilGradingQualityFactor`; `crop-zones.ts` | source-verified |
| Planter → later operations | `FieldState.compaction` (yield × `compactionYieldFactor`), `cropStand.stage`, failed stand triggers replant recommendation | scheduler `plant_field` `REPLANT_REQUIRED`, `get_replant_advice` | source-verified |
| Breakdown → shared capacity | `MachineState.outOfService/readyTick` → `machineCapabilityVerdict` blocks dispatch; repair queue/parts lead-time (`repairPartsDelayDays`, `repairDowntimeDays`); `shop.bayHours` | scheduler activation, `manage_shop`, `customHireWindowAvailable` | source-verified |
| Planter → workers | yard repair `labour` worker hours/fatigue; planting operator `operatorQualifiedForOperation` fatigue/injury/certification | `updateWorkerDay`, scheduler | source-verified |
| Planter → contractors | `customHireWindowAvailable` + `customHireWindowCostCents` (recorded-only cover) | `scheduler/work-orders.ts` | source-verified |
| Planter → contamination | **No link**: `SeedLotState.contamination` has no writer; `seedLotExitGate` has no caller | — | source-verified |
| Fire/spill → field/water | `machine.spill.spreadFieldId`, `spreadImplementId`, `workerExposed`; cleanup at Night via `settleMachineSpills` | `settleMachineSpills` | source-verified |

## Per asset

- `planter_8row` / `planter_16row`: fuel and wear couple to the bound tractor; breakdown halts the order and occupies a shop bay (4 h/job) plus parts lead time.
- `potato_planter_4row`: adds `crop_scope` coupling (`CROP_SCOPE_MISMATCH` at dispatch) and potato-specific plant windows/replant triggers.
- No planter-specific contamination propagation exists, so the "contaminated seed reaches stored lots, crops, workers, soil and water" leg of the prompt is **not provable**.

## Gate result

**Partially functional.** Tractor, field, seed inventory, later harvest, workers, contractors and shop capacity all propagate through persisted ids. The contamination spread chain is absent (dead `seedLotExitGate` / unproduced `contamination`).

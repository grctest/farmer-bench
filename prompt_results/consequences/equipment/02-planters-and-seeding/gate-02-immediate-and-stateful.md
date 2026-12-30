# Gate 2 — Immediate and stateful

Requirement: the first material effect changes persisted planter/seed/order/field/stand/inventory/safety/liability state.

## Trace tuple

| Trigger | First persisted mutation | Writer | Evidence |
|---|---|---|---|
| Uncalibrated planter used | `MachineState.calibrationDays.planter` stays undefined; `NoticeState` `PLANTER_UNCALIBRATED`; completion sets `FieldState.cropStand` with reduced `populationFactor` (×0.88) and `seedQuality` (×0.9856) | `machinery-system.ts#applyCalibrationConsequences`; `crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Wrong / underpowered bind | `checkMachineConfigure` returns `IMPLEMENT_INCOMPATIBLE` before any state write; `configure_machine` stamps `machine.configure.attachmentId` only when accepted | `machinery.ts#checkMachineConfigure`; `machinery-configure.ts` | source-verified |
| `precision_seed_meter` add without weight | `machine.configure.implementWeightKg` is overwritten with `optionsAdjust.weightKg` (40 kg), dropping the 2800/4500 kg implement weight | `machinery-configure.ts#configureMachineToolEntry` (bug) | source-verified |
| Plant into wet soil | `FieldState.compaction` increases via `compactionUplift` (wet base 0.02 + weight term, clamps 0..0.25); `cropStand` stamped | `crop-completion.ts`; `soil-grading.ts#compactionUplift` | source-verified |
| Cold planting | `field.frostRiskFlag` set by `plantingFrostStandFails`; frost stand factor reduces population | `registry-work-order-planting.ts`; `crop-completion.ts` | source-verified |
| Planting completion | `InventoryLotState.quantity/valueCents` reduced; ledger `seed` debit / `inventory` credit; `cropStand` stored; `WorkOrderState.status='complete'` | `postPlantingSeedExpense`; `applyCropWorkOrderCompletion` | source-verified |
| Breakdown | `MachineState.outOfService=true`, `readyTick`, spill stamp (`machine.spill`), paused order | `machinery-system.ts` (Night) | source-verified |
| Fire | `MachineState.condition` reduced (15/25/35 by severity), `outOfService=true`, `lastFireEventId` | `machinery.ts#applyMachineFireDamage` | source-verified |
| Day 365 boundary | `field.compaction` not reset; `calibrationDays` ordinals not reset; `engineHours` not reset | source | source-verified |

## Per asset

- `planter_8row`: opening instance has no `calibrationDays`, `engineHours` is `null` (accumulates on first worked tick), `condition=65`. First planting without calibration stamps reduced stand in `FieldState.cropStand`.
- `planter_16row`: same plus `tier T2` acquisition gate; first persisted effect is the `configure` stamp / `calibrationDays` when added.
- `potato_planter_4row`: same; planting a non-potato crop is refused before state write (`CROP_SCOPE_MISMATCH`).

## Gate result

**Fully functional** for state mutation (all listed triggers mutate persisted state). The configure-weight overwrite is a state *correctness* defect carried to gate 3, not a missing mutation.

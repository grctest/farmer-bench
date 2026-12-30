# Stage 3 — Work enabled, crop scope and compatibility

**Verdict: functional (source-verified).** The planter binds only behind a 150 hp
tractor with a matching attachment, validates `[potato]` at activation, and is
refused on other crops.

Evidence class: **source-verified**. No runtime probe was run.

## Evidence matrix

| Gate | Observation | Source symbol | Class |
|---|---|---|---|
| Crop scope | A `plant` order is refused `CROP_SCOPE_MISMATCH` when the planting implement's non-empty `crop_scope` does not cover the ordered crop. The planter scope is `["potato"]`, so corn/soybean/sugar beet planting is refused even if the field is labelled potato | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, `src/farmbench/engine/machinery.ts#headerCoversCrop` | source-verified |
| Activation parity | Both `activate_work_order` and scheduler dispatch call the same `machineCapabilityVerdict` | `src/farmbench/tools/registry-work-order-activation.ts`, `src/farmbench/engine/scheduler/machine-capability.ts` | source-verified |
| Power unit | A tractor-bound implement must have enough `power_hp`; the row-crop 150 tractor (`power_hp 150`) meets the planter's `required_power_hp 150`; a 75 hp tractor fails with `IMPLEMENT_INCOMPATIBLE` | `src/farmbench/engine/machinery.ts#checkMachineConfigure` | source-verified |
| Attach switch | A changed attachment adds `ATTACH_SWITCH_HOURS` (0.5 h) and switch km at `SWITCH_TRAVEL_KMH` (8 kph), charged to the bound order | `src/farmbench/engine/machinery.ts#ATTACH_SWITCH_HOURS`, `#checkMachineConfigure` | source-verified |
| Capacity | The planting order's `areaRateAcH` is the catalog `acres_per_hour` (3 ac/h) when published, overriding the geometry plan | `src/farmbench/tools/registry-work-orders.ts` | source-verified |
| Operator | `operatorQualifiedForOperation` gates the crew hand; the bound operator/fleet binds or queues | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` | source-verified |
| No double-book | A grounded / out-of-service / laid-up / expiring-lease / undelivered / overdue-service **attachment** is refused in the shared verdict; the fleet record is unique (duplicate equipment acquisition refused); the tractor slot is claimed per order (`boundMachineIds`) | `src/farmbench/engine/scheduler/machine-capability.ts`, `src/farmbench/engine/scheduler/work-orders.ts#boundMachineIds` | source-verified |
| Tractor capability | `row_crop_tractor_150` publishes only `["transport_machine"]`, so the planter must be attached with `configure_machine` before a `plant` order can pass the verdict | `src/farmbench/catalog/data/equipment.json`, `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` | source-verified |

## Trace

- **Public tool / action.** `plant_field` creates a `plant_crop` proposal
  (`registry-work-order-planting.ts#createPlantingWorkOrder`); `activate_work_order`
  binds the power unit and operator; `configure_machine { machineId, attachmentId,
  kind }` attaches the planter and charges switch time.
- **Handler → engine mutation.** `createPlantingWorkOrder` stamps `effectData`
  (crop, `seedUnits`, `populationFactor`, depth/down-force, plate/meter, seed lot).
  Activation writes `machineId`, `operatorId`, `configuredAttachmentId`, and the
  switch-time pending field.
- **Scheduler / Night.** `createSchedulerSystem` → `runScheduler` dispatches the
  queued order; `advanceWorkOrder` consumes `areaRateAcH`; `machineCapabilityVerdict`
  re-runs every tick.
- **Persisted state.** `MachineState.attachmentId`/`configure`, work order
  `machineId`, `effectData.cropId`, `effectData.kind: 'plant_crop'`.
- **Observation.** Field/work-order views publish the `areaRateAcH` and the
  paused reason/enabling tool (`configure_machine` / `plant_field`).

## Caveat

- The published `areaRateAcH` is the catalog 3 ac/h; condition scaling is applied
  later at dispatch (see Stage 6 and PLANTER-01). Condition still gates
  grounding/availability through the verdict and `machineGrounded`.
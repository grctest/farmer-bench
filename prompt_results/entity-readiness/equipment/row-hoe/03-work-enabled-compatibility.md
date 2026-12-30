# 3. Work enabled and compatibility

## Scope anchor

`weed` is a real work order. `checkMachineConfigure` admits a compatible 75 hp
tractor with the 6.1 m hoe and rejects an unmatched unit; 0.5 h attach and 8 kph
travel accrue against the order; operator qualification, crew-hours and row
spacing bind or queue with an actionable path; capacity follows width, speed and
`machineWorkRateFactor`; a committed, leased, grounded or laid-up hoe cannot be
double-booked.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| `weed` is a work order | `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (line 76) | `'weed'` is in the closed operation list; `start_work_order` accepts it. | source-verified |
| Public creation | `tools/registry/scheduler.ts#start_work_order` → `tools/registry-work-orders.ts#createOperationWorkOrder`; `resolveOperationSeams` (line 740) | For `operation: 'weed'` with `tool: 'row_hoe'`, resolves the owned implement (accepts `hoe`, `row_hoe`, id, equipmentId) and stores `configuredAttachmentId`; if absent, `VALIDATION_ERROR` with `ownedImplements` and `enablingTool: get_machinery_status`. | source-verified |
| Compatibility gate | `engine/machinery.ts#checkMachineConfigure` (line 894) | Rejects `powerHp < required_power_hp` (75) with `IMPLEMENT_INCOMPATIBLE`; rejects capabilities not including `weed`; validates `mount`. | source-verified |
| Mounted-implement gate | `engine/scheduler/machine-capability.ts` `mountedOperation` (lines 609-635) | A `weed` order cannot run on a bare tractor: requires a tractor-mounted implement with `weed`, otherwise `IMPLEMENT_INCOMPATIBLE` (`enablingTool: configure_machine`). | source-verified |
| Attach / travel time | `ATTACH_SWITCH_HOURS = 0.5`, `SWITCH_TRAVEL_KMH = 8` (machinery.ts 823-828); activation `resolveMachineBinding` (line 1346) + binding block (1223-1243) | `checkMachineConfigure` returns `switchHours` 0.5 (and `switchKm = 0.5 × 8 = 4.0`) when the attachment changes; activation stamps `totalDistanceKm`/`remainingDistanceKm` and `switchHoursPending`; the scheduler burns `switchHoursPending` before field hours. **Gap F-02**: a `tool:`-only order carries `configuredAttachmentId` but `resolveMachineBinding` only reads `input.attachmentId`/the stamped machine attachment, so the first activation charges no 0.5 h switch. | source-verified |
| Operator safety certificate | `engine/workforce.ts#equipmentOperationSafetyGate` (line 288); activation (line 519) | A hired worker on `weed` must hold `equipment_training`; owner is exempt; missing cert → `NOT_CERTIFIED` (enabling `manage_workforce`). | source-verified |
| Operator skill / specialty | `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` (line 249), `#operatorQualifiedForOperation` (line 273); activation lines 545-575 | `weed` is **absent** from `SPECIALTY_FOR_OPERATION`, so only the field-work floor (`FIELD_WORK_MIN_SKILL`) applies and `machineOperation` is false (no `machine_operator` specialty, no PPE gate). **Finding F-01**. | source-verified |
| Crew / queue path | activation lines 1130-1175; `queueWorkOrder(phase_capacity)` | Busy machine/attachment → `MACHINE_BUSY`; busy operator → `OPERATOR_BUSY`; saturated crew/machine slots → order queued with `queuedReason: 'phase_capacity'`, `enablingTool: 'end_phase'`; `get_action_capacity` reports the same slots. | source-verified |
| Capacity from width/speed | `tools/registry-work-orders.ts#planOperationCapacity` (line 584) → `engine/physics.ts#planOperation` (line 33) | Uses catalog `working_width_m` 6.1 m; since `working_speed_kph` is null it uses `PUBLISHED_WORK_SPEED_KMH = 6` at 0.8 efficiency (`areaRateAcH` ≈ 7.2 ac/h); scheduler multiplies productive hours by `machineWorkRateFactor(machine.condition)` and the attachment's factor. | source-verified |
| No double-book / state gates | `machineLaidUpForYear`, `machineGrounded`, `machineServiceOverdue`, `boundMachineIds`/`boundAttachmentIds` | Laid-up → `MACHINE_LAID_UP` (`unlay_machine`); grounded → `MACHINE_OUT_OF_SERVICE` (`repair_machine`); overdue → `DUE_SERVICE` (`schedule_maintenance`); bound machine/attachment → `MACHINE_BUSY`; lease-expired → refused. | source-verified |

## End-to-end trace

`start_work_order(operation:'weed', fieldId, tool:'row_hoe')` →
`createOperationWorkOrder` → `resolveOperationSeams` → order persisted with
`configuredAttachmentId`. `activate_work_order(machineId, operatorId)` →
`resolveMachineBinding` → `checkMachineConfigure` → `activateOperationWorkOrder`
→ `machineCapabilityVerdict` → scheduler `runScheduler` →
`advanceWorkOrder` at `areaRateAcH × machineWorkRateFactor` → completion
`applyFieldOperationCompletion`.

## Verdict

**Partially functional (source-verified)**: the loop exists; F-01 (no
`machine_operator` specialty / PPE gate for `weed`) and F-02 (switch hours not
charged on the `configuredAttachmentId` path) remain.


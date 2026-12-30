# 3. Work enabled and compatibility

## Scope anchor

`weed` is a real work order. `checkMachineConfigure` admits a compatible 75 hp
tractor with the 6.1 m weeder and rejects an unmatched unit; 0.5 h attach and
8 kph travel accrue against the order. Operator skill/qualification and crew
hours bind or queue with an actionable path; field capacity follows from width,
speed and `machineWorkRateFactor`; a committed, leased-out, grounded or
laid-up weeder cannot be double-booked.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| `weed` is a work order | `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` line 76 | `'weed'` is in the closed operation list; `start_work_order` accepts it. | source-verified |
| Public creation | `tools/registry/scheduler.ts#start_work_order` (line 347) → `tools/registry-work-orders.ts#createOperationWorkOrder` (line 833) | `start_work_order` takes `operation: 'weed'`, `fieldId`, optional `tool`/`implementId`; `resolveOperationSeams` resolves an owned weeder or returns `VALIDATION_ERROR` with `ownedImplements` and `enablingTool: get_machinery_status`; stores `configuredAttachmentId` on the order. | source-verified |
| Compatibility gate | `engine/machinery.ts#checkMachineConfigure` (line 894) | Rejects `powerHp < required_power_hp` (75) with `IMPLEMENT_INCOMPATIBLE`; rejects an implement whose `capabilities` do not include `weed`; validates header `mount: combine`. | source-verified |
| Mounted-implement gate | `engine/scheduler/machine-capability.ts` `mountedOperation` (lines 608-635) | A `weed` order cannot run on a bare tractor: requires a tractor-mounted implement with `weed`, otherwise `IMPLEMENT_INCOMPATIBLE` (`enablingTool: configure_machine`). | source-verified |
| Attach / travel time | `ATTACH_SWITCH_HOURS = 0.5`, `SWITCH_TRAVEL_KMH = 8` (machinery.ts 823-828), `resolveMachineBinding` + activation (1205-1245) | When the caller passes `attachmentId` on activation or the tractor is stamped with a different implement, `switchHours = 0.5`, `switchKm = 4.0`; stored on the order as `switchHoursPending` and `totalDistanceKm`/`remainingDistanceKm`. The scheduler burns `switchHoursPending` before field hours (`scheduler/index.ts` 1107-1116). **Gap F-02**: the `configuredAttachmentId`-only path (order created with `tool:`) does not charge the switch. | source-verified |
| Operator qualification | `engine/workforce.ts#equipmentOperationSafetyGate` (line 290) + activation `NOT_CERTIFIED`/`INSUFFICIENT_SKILL` | A hired worker on a `weed` order needs `equipment_training` (`NOT_CERTIFIED` otherwise; owner exempt). Skill < 0.5 lowers `weedPassTimingOutcome` efficacy/injures the stand. | source-verified |
| Crew/queue path | activation (lines 1150-1175), `queueWorkOrder(phase_capacity)` | A busy machine/operator gets `MACHINE_BUSY`/`OPERATOR_BUSY`; saturated crew queues the order with `enablingTool: activate_work_order`; `get_action_capacity` reports the same slots. | source-verified |
| Capacity from width/speed | `tools/registry-work-orders.ts#planOperationCapacity` (line 584) → `engine/physics.ts#planOperation` (line 33) | Pulls the catalog row's 6.1 m width; with no published `working_speed_kph` it uses `PUBLISHED_WORK_SPEED_KMH = 6` and 0.8 efficiency → `areaRateAcH` = 6.1×6×0.8/10×2.471 ≈ 7.2 ac/h. The scheduler multiplies productive hours by `machineWorkRateFactor(condition)` (`scheduler/index.ts` 1124-1129). | source-verified |
| No double-booking / state gates | `machineLaidUpForYear` (activation 1446, capability 195), `machineGrounded`, `machineDelivered`, `machineServiceOverdue` (`DUE_SERVICE`), `boundMachineIds`/`busyAttachment` | Laid-up → `MACHINE_LAID_UP` (`enablingTool: unlay_machine`); grounded → `MACHINE_OUT_OF_SERVICE` (`repair_machine`); overdue → `DUE_SERVICE` (`schedule_maintenance`); already-bound machine/attachment → `MACHINE_BUSY`. | source-verified |

## End-to-end trace

`start_work_order(operation:'weed', fieldId, tool:'mechanical_weeder')` →
`createOperationWorkOrder` → `resolveOperationSeams` → order persisted
(`configuredAttachmentId`). `activate_work_order(machineId: 75hp tractor,
operatorId)` → `resolveMachineBinding` → `checkMachineConfigure` →
`activateOperationWorkOrder` → scheduler `runScheduler` → `capableMachineIds`
(`machineCapabilityVerdict`) → `advanceWorkOrder` with `areaRateAcH ×
machineWorkRateFactor` → completion `applyFieldOperationCompletion`.

## Verdict

**Partially functional (source-verified)**: the loop is present, with the
Medium defect F-02 (switch-hours drift on the `configuredAttachmentId` path).

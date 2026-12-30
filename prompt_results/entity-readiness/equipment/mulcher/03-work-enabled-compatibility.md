# 03 — Work enabled and compatibility

## Scope

Verify both operations are real work orders; `configure_machine`/`checkMachineConfigure`
admits a 75 hp tractor with the 4.6 m mulcher and rejects an unmatched power unit; attach
(0.5 h) and travel (8 kph) accrue; operator qualification and crew hours bind or queue; the
8 ac/h capacity is catalog-derived and condition-scaled; a committed/leased/grounded/laid-up
mulcher cannot be double-booked.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Both operations are real `WORK_ORDER_OPERATIONS` | Pass | source-verified | `engine/scheduler/work-orders.ts:71–106` |
| HP gate reads catalog 75 hp | Pass | source-verified | `engine/machinery.ts#checkMachineConfigure` 894–1027 (hp block), called from `tools/registry/machinery-configure.ts:352–380` |
| Mount matches tractor | Pass | source-verified | `machinery-configure.ts:323–345` compares `attachment.mount ('tractor')` to `boundEquip.kind ('tractor')` |
| Attach/who blocked when mulcher grounded/laid up/out of service/undelivered | Pass | source-verified | `resolveFleetBinding` `machinery-configure.ts:46–114`; also `machineCapabilityVerdict` checks attachment state (`machine-capability.ts:653–740`) |
| Attach 0.5 h + 8 kph travel | Pass | source-verified | `ATTACH_SWITCH_HOURS = 0.5`, `SWITCH_TRAVEL_KMH = 8` (`engine/machinery.ts:823–828`); `switchKm/switchHours` returned at `checkMachineConfigure` and stamped `switchHoursPending` at `registry-work-order-activation.ts:1229–1243` |
| Capacity from catalog row (8 ac/h) | Pass | source-verified | `planOperationCapacity` `registry-work-orders.ts:584–730` — `areaRateAcH = implementRow.acres_per_hour` |
| Capacity scales with condition | Pass | source-verified | `machineWorkRateFactor` in `scheduler/index.ts:1126` (1 at ≥70; 0.8–0.9 at 40–69; 0 below 40) |
| Operator qualification (mulch) | Pass | source-verified | `SPECIALTY_FOR_OPERATION.mulch = 'machine_operator'` (`scheduler/index.ts:260`), checked in `operatorQualifiedForOperation` (`scheduler/index.ts:327–357`) |
| Operator qualification (terminate_cover) | **Partial** | source-verified | `terminate_cover` is absent from `SPECIALTY_FOR_OPERATION`, so a hired hand needs only the field-work floor, not `machine_operator` |
| Crew-hours bind or queue | Pass | source-verified | `activateOperationWorkOrder` (reserve/queue on `phase_capacity` with `enablingTool: 'end_phase'`) `registry-work-order-activation.ts:1148–1173` |
| Double-booking: machine | Pass | source-verified | `boundMachineIds(otherOrders).includes(machineId)` → `MACHINE_BUSY` (`registry-work-order-activation.ts:1125–1127`) |
| Double-booking: implement | Pass | source-verified | `boundAttachmentIds(otherOrders)` check (`registry-work-order-activation.ts:1128–1141`) → `MACHINE_BUSY` |
| **Operator/model control: requires the mulcher implement** | **Fail (High)** | source-verified | `machineCapabilityVerdict`: `mountedOperation` covers only `till/roll/weed/stone_pick` (`engine/scheduler/machine-capability.ts:613–631`); `mulch`/`terminate_cover` are not required to bind an attachment, so a bare tractor (`mount: self_propelled`, `capabilities: ['transport_machine']`) passes the whole capability verdict for a mulch order (all earlier refusal branches are skipped) |
| Laid-up/grounded/leased-expired machine refused | Pass | source-verified | `machineCapabilityVerdict` `machine-capability.ts:160–240` |

## End-to-end trace

- **Exposed:** `start_work_order` (creation) + `activate_work_order` (order 12) +
  `configure_machine` (order 47.5).
- **Reachable:** the agent creates `start_work_order {operation:'mulch', fieldId,
  attachmentId:<mulcherId>}` and `activate_work_order {workOrderId, machineId:<tractorId>,
  operatorId}`. `checkMachineConfigure`/`resolveFleetBinding` validate the mulcher's state
  and the 75 hp tractor against the 75 hp requirement.
- **Executed:** `activateOperationWorkOrder` calls `machineCapabilityVerdict`, refuses
  incompatible power units (`IMPLEMENT_INCOMPATIBLE`), applied implement capability check
  (`attachment.capabilities.includes(order.operation)` at `machine-capability.ts:830–860`),
  and the `attachment.required_power_hp` check. It then reserves/queues the order, stamps
  `configuredAttachmentId` on the order and `attachmentId`/`configure.attachmentId` on the
  tractor (`registry-work-order-activation.ts:1200–1275`), and adds switch travel
  (`switchHoursPending`, `remainingDistanceKm`).
- **Effective:** `createSchedulerSystem` advances the order at `areaRateAcH ×
  machineWorkRateFactor(tractor × implement condition) × (1 − slip)`, charging the switch
  hours before field work (`scheduler/index.ts:1104–1140`).
- **Observable:** `get_action_capacity` publishes `governingConstraint` (tractor, implement,
  fuel-buffer, crew) from the same `machineCapabilityVerdict`; `get_machinery_status`
  publishes the configure stamps and `get_work_orders` the `configuredAttachmentId`.
- **Settled:** fuel and wear post on the working implement/tractor (see stage 07).
- **Repeatable:** the next operation reuses the same binding; a second order cannot bind a
  busy machine or attachment.

## Findings

- **MULCHER-H-01 (High):** a bare tractor satisfies the capability gate for `mulch` and
  `terminate_cover`. `mountedOperation` in `machineCapabilityVerdict` lists only
  `till | roll | weed | stone_pick`; the `fleetCaps` set is derived from the **whole
  catalog**, not the owned fleet, so the presence of the `mulcher` row in the catalog makes
  `fleetCaps.has('mulch')` true for every farm. A tractor with no implement bound passes,
  and `get_action_capacity`/`governingConstraintForWorkOrder` read the same ok verdict
  (`capacity.ts:981–1026`) and do not flag the missing implement. Putting the mulcher in
  the implement slot is therefore optional, which removes the economic reason to buy or
  lease it.
- **MULCHER-M-02 (Medium, cross-ref):** discoverability of the `mulch` operation.
- **MULCHER-L-01 (Low):** `terminate_cover` is not in `SPECIALTY_FOR_OPERATION`; a hired
  hand can run it without the `machine_operator` specialty that `mulch` requires.

## Proposed fix for MULCHER-H-01

In `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, add
`mulch` and `terminate_cover` to the `mountedOperation` set (the predicate already keys on
`machines.some(entry => entry.mount === 'tractor' && entry.capabilities.includes(op))`,
which is true for the catalog `mulcher` row), and replace the fleet-wide `fleetCaps`
catalog scan with the owned delivered fleet when the farm has one. Regression:
positive — `activate_work_order` with a bare tractor and no mulcher returns
`IMPLEMENT_INCOMPATIBLE {enablingTool:'configure_machine'}`; negative — the same call with
`attachmentId` set to an owned, serviceable mulcher and a 75 hp tractor returns `OK`.

## Outcome

The configure gate and capacity math are correct, but the mulcher is not gate-enforced as
the required implement. Stage is **partially functional**.

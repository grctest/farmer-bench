# 03 — Work enabled and compatibility

Stage verdict: **Partially functional (source-verified)**.
No runtime probe was performed.

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| `stone_pick` is a real work order | in `WORK_ORDER_OPERATIONS` and `SPECIALTY_FOR_OPERATION` | `src/farmbench/engine/scheduler/work-orders.ts`; `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` | source-verified |
| Public create tool | `start_work_order` (`order 10`, `phase 'M/A/E'`) -> `createOperationWorkOrder` | `src/farmbench/tools/registry/scheduler.ts`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` | source-verified |
| Public activate tool | `activate_work_order` (`order 12`, `'M/A/E'`) -> `activateOperationWorkOrder` | `src/farmbench/tools/registry/scheduler.ts`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Config tool | `configure_machine` (`order 47.5`, `'M/A/E'`) | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` | source-verified |
| 75 hp gate | `checkMachineConfigure` rejects power unit below `required_power_hp` 75 with `IMPLEMENT_INCOMPATIBLE` | `src/farmbench/engine/machinery.ts#checkMachineConfigure`; `machineCapabilityVerdict` `requiredHp` block | source-verified |
| Wrong operation refused | attachment not advertising `stone_pick` -> `IMPLEMENT_INCOMPATIBLE` | `machineCapabilityVerdict` `attachment.capabilities.includes(order.operation)`; `checkMachineConfigure` | source-verified |
| Bare tractor refused | `mountedOperation` includes `stone_pick`; no bound implement -> `IMPLEMENT_INCOMPATIBLE` | `src/farmbench/engine/scheduler/machine-capability.ts` mountedOperation | source-verified |
| 0.5 h attach / 8 kph travel | `ATTACH_SWITCH_HOURS = 0.5`, `SWITCH_TRAVEL_KMH = 8`; `switchHoursPending` charged against order | `src/farmbench/engine/machinery.ts#ATTACH_SWITCH_HOURS`; `activateOperationWorkOrder` binding block | source-verified |
| Operator qualification | `operatorQualifiedForOperation` requires skill ≥ `FIELD_WORK_MIN_SKILL` and `machine_operator` specialty; owner exempt from certs | `src/farmbench/engine/scheduler/index.ts`; `src/farmbench/tools/registry-work-order-activation.ts` | source-verified |
| Crew hours | `workerWithinDailyShiftCap` / `OWNER_OPERATOR_BANDS` gate; over-cap yields `DAILY_HOURS_EXCEEDED` / `OWNER_HOURS_EXCEEDED` | activation preflight | source-verified |
| 3 ac/h derivation | **partially** — catalog `acres_per_hour: 3` overrides `plan.areaRateAcH`; the tractor/picker condition multiplies it at dispatch, but the picker's own condition is **not** applied (**F-02**) | `src/farmbench/tools/registry-work-orders.ts#planOperationCapacity`; `src/farmbench/engine/scheduler/index.ts` rate lines | source-verified |
| Order rate recompute on bind | **missing** — `areaRateAcH` is frozen at creation and not recalculated when activation binds a different/missing implement (**F-01**) | `createOperationWorkOrder`; `activateOperationWorkOrder` has no `areaRateAcH` write | source-verified |
| Double booking blocked | `boundMachineIds` / `boundAttachmentIds` / `boundOperatorIds` refuse `MACHINE_BUSY` / `OPERATOR_BUSY`; ground/laid-up/expired lease refused earlier | activation preflight; `src/farmbench/engine/scheduler/work-orders.ts#boundMachineIds` | source-verified |
| Working machine condition | only the power unit's `machineWorkRateFactor` applies to `stone_pick`; attachment condition is gated only at <40 grounding | scheduler `conditionScalingAttachment` list; `machineGrounded` | source-verified |

## End-to-end trace

1. **Expose** — `start_work_order` is provider-visible and admits `operation: 'stone_pick'`
   through the closed fallback key set (`operation`, `fieldId`, `machineId`,
   `attachmentId`, `operatorId`, `zones`, ...).
2. **Reachability** — order proposal is created without requiring a machine;
   `activate_work_order` then requires a `machineId` and `operatorId`
   (`VALIDATION_ERROR` / `NO_OPERATOR`).
3. **Binding** — `activateOperationWorkOrder` runs:
   `resolveMachineBinding` → `machineCapabilityVerdict` →
   operator qualification → fuel pre-flight → capacity check → `activateWorkOrder`
   (which runs the verdict again) → `reserveWorkOrder` stamps `machineId` and
   `operatorId` → implement/header binding stamps `configuredAttachmentId`
   and `configuredHeaderId` on the order and the tractor.
4. **Mutation** — order status becomes `active`; `switchHoursPending` added for an
   attachment change; tractor `configure.attachmentId` updated.
5. **Night/scheduler** — `createSchedulerSystem` -> `runScheduler` advances the
   order; `machineWorkRateFactor(machine.condition)` scales progress; progress is
   persisted on the order; completion is applied via
   `applyOperationCompletion`/`applyFieldOperationCompletion`.
6. **Observation/alert** — `get_action_capacity` publishes capacity and
   `governingConstraint`; observed machine fields publish condition, service
   clock and grounding; activation failures return specific codes.
7. **Ledger/NAV** — activation itself is cash-free; the pass posts fuel and wear
   in `postWorkOrderCosts`.
8. **Invariants** — `assertStateInvariants` after the invoke; `activateWorkOrder`
   rejects an illegal status transition.

## Findings

- **F-01 (High)** — `createOperationWorkOrder` computes `areaRateAcH` from the
  implement row discoverable at creation time. If the order is created with only
  `{operation:'stone_pick', fieldId}` (the default UI/action-catalog path), the
  legacy defaults give `6 m × 6 km/h × 0.8 / 10 × 2.471 ≈ 7.12 ac/h` instead of
  the picker's published 3 ac/h, and activation never recomputes it.
- **F-02 (Medium)** — `conditionScalingAttachment` in
  `src/farmbench/engine/scheduler/index.ts` is restricted to `till` and `weed`,
  so the picker's persisted condition 40–69 does not slow a `stone_pick` pass
  (only the tractor's condition does). The picker's condition still drives
  grounding (<40), breakdown hazard and repair.

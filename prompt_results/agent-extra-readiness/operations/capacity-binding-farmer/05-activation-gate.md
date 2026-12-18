# Stage 5 — Activation gate: does activation require a bound slot before seed deduction?

**Verdict: WORKS for slot gating; no seed is deducted inside the activation gate.**

## Works

`src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` (`:2786-2806`) delegates
to `activateCropWorkOrderCore` (`:2656-2784`):

- With no explicit machine/operator and `requireRunnable: true`, it calls
  `bindRunnableCropWorkOrder` (`:2686`). That helper (`registry-work-order-zones.ts:274-334`)
  derives live `capacityResourcesForState` (`:279`), enumerates free serviceable machines and
  unbound operators (`:291-310`), and binds or queues rather than leaving a charged `proposed`
  order.
- With explicit machine/operator, it calls `activateOperationWorkOrder` with catalog-aware
  resources (`registry-work-orders.ts:2718-2728`). That function
  (`registry-work-order-activation.ts:132`) checks machine out-of-service/grounded/not-delivered,
  `machineCapabilityVerdict`, truck double-booking, busy machine/attachment/operator and the
  `phaseCapacity`-derived crew budget (`:1006-1062`), then binds with `activateWorkOrder` (`:1064-1074`).
- Capability refusals (`IMPLEMENT_INCOMPATIBLE`, `NO_CAPABLE_EQUIPMENT`, `CROP_SCOPE_MISMATCH`) are
  rejected outright with `configure_machine` (`:2732-2767`); pure capacity pressure is queued with
  `queuedReason` and `withActivationView` status (`:2769-2783`). Activation parity holds because
  the tool and scheduler share `machineCapabilityVerdict` (`lat.md/scheduler.md#Activation parity`).
- **No seed consumption occurs in this function or in `activateOperationWorkOrder`.** Seed is
  consumed by the caller only after `isBoundWorkOrder` confirms `active`/`reserved`
  (`registry-work-order-planting.ts:102-111`, `:1661-1682`).

## Broken / missing for an AI agent

- A `DUE_SERVICE` machine is counted as a slot by `capacityResourcesForState` but refused by
  `machineCapabilityVerdict` (`machine-capability.ts:246-256`). In `activateCropWorkOrderCore`,
  `DUE_SERVICE` is not one of the outright-refused capability codes, so it falls into the generic
  queue branch with `queuedReason: 'DUE_SERVICE'` and **no `enablingTool`** (`:2769-2783`). The
  agent sees a queued order without the `schedule_maintenance` recovery hint that the verdict
  itself carries.
- The owner crew-slot floor `Math.max(effectiveResources.crew, 1 + employedCount)`
  (`activation.ts:1006`) is not exposed in the capacity view (prior F3, still present).

## Fix

Treat `DUE_SERVICE` like the other capability refusals in `activateCropWorkOrderCore` and forward
the verdict's `enablingTool: 'schedule_maintenance'`; exclude service-overdue machines in
`capacityResourcesForState` (F2); publish the owner slot floor via `get_action_capacity`.

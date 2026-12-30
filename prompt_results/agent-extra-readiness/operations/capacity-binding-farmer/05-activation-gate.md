# 05 Activation gate

**Question:** does `maybeActivateCropWorkOrder` activate only when a slot is bound?

## What works

- `maybeActivateCropWorkOrder`
  (`src/farmbench/tools/registry-work-orders.ts:2987`) delegates to
  `activateCropWorkOrderCore` (~2829):
  - with no machine/operator supplied it calls `bindRunnableCropWorkOrder`
    (`src/farmbench/tools/registry-work-order-zones.ts:274`), which searches
    free serviceable machines and free operators and only returns `OK` when
    `activateOperationWorkOrder` accepts a pair;
  - pure capacity pressure leaves the order `queued` (never `active`), and the
    result is annotated with `workOrderId`, `workOrderStatus` and
    `enablingTool: 'activate_work_order'`.
- `activateOperationWorkOrder`
  (`src/farmbench/tools/registry-work-order-activation.ts:143`) enforces the
  gate: operator availability/qualification, machine serviceability, the shared
  `machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts:134`),
  fuel pre-flight, crew slot budget (`crewSlotsAfterReserves` + `availableSlotsFor`)
  and machine busy checks.
- Seed spend is **downstream of binding**: `createPlantingWorkOrder` only calls
  `consumeSeedInventoryForPlantOrder` after `isBoundWorkOrder(result)`
  (`registry-work-order-planting.ts:1731`); `maybeActivateCropWorkOrder` itself
  never touches seed. So an order that cannot bind cannot spend seed.
- `createPlantingWorkOrder` passes `{ requireRunnable: true }`, so a successful
  auto-bind turns the proposal into an active order in the same tool call
  (by design; see `lat.md/tool-domains.md#Work-order tools`).

## Evidence from the seed-1 probe

`probes/probe-binding-seed.seed1.ts`:

- Scenario A: no implement configured → `plant_field` returns `QUEUED`
  (`workOrderStatus: 'queued'`, `enablingTool: 'activate_work_order'`), seed
  unchanged.
- Scenario B: `configure_machine` (tractor ← planter) → `plant_field` binds
  `row_crop_tractor_150` + `W-owner` and returns `OK`, `status: active`.
- Scenario C: owner busy → `QUEUED`; after the owner frees and a tick runs, the
  scheduler binds `utility_tractor_75` + `W-owner` and sets `seedSettled: true`.
- Scenario D: explicit `machine_id` + `operatorId` + `attachmentId` on
  `plant_field` → `NO_CAPABLE_EQUIPMENT` (status `proposed`).

## What is broken or missing

- **Dead-end recovery advisory (F2):** `activateOperationWorkOrder` returns
  `OK { id, alreadyScheduled: true }` for **any** order in `active`, `queued`
  or `reserved` (`registry-work-order-activation.ts:223-236`). A queued order
  produced by the auto-bind path can never be bound through the
  `activate_work_order` tool that the activation result tells the agent to use.
  Probe A confirms it: `activate_work_order` on the queued `WO-001` returns
  `OK` and leaves `machineId: null`.
- **Auto-bind lacks implement pairing for planting (F2):**
  `bindRunnableCropWorkOrder` models a tractor+implement pairing only for
  `harvest` and `spray` (zones.ts ~329-470). For `plant` it tries each free
  machine alone; a bare tractor lacks the `plant` capability and a bare planter
  fails the `mount: 'tractor'` power check, so every pair fails and the order
  falls through to the `phase_capacity` queue even when capacity is free
  (`zones.ts` ~500-540). That is the root cause of the wrong `queuedReason`.
- **Attachment argument dropped (F3):** `activateCropWorkOrderCore` forwards
  only `{ id, machineId, operatorId }` to `activateOperationWorkOrder`, so an
  explicit `attachmentId` on `plant_field` never reaches
  `resolveMachineBinding` (probe D).
- A `NO_CAPABLE_EQUIPMENT` refusal leaves the proposal in state
  (`workOrderStatus: 'proposed'`, scenario D). It is re-activatable once an
  implement is configured, but it is a stranded order the agent did not see
  created.

## Verdict

**Works for configured implements; broken wiring on queued orders and explicit
attachments.** `source-verified`, `runtime-probed`.


# Stage 5 — Activation gate

## Question

Does `maybeActivateCropWorkOrder` activate only when a slot is bound, and does activation require a bound slot before any seed deduction?

## Intended contract (docs)

`lat.md/tool-domains.md#Work-order tools:29` describes `maybeActivateCropWorkOrder` as the gate that keeps a proposal when resources cannot be bound; `lat.md/scheduler.md#Scheduling loop:35` says the scheduler assigns qualified operators and enforces qualification/truck/fatigue rules; `lat.md/runner-internals.md#Phase control and reflection:17` and `runner/dispatcher.ts#closePhaseAtRoundLimit` tie phase closure to round budgets.

## What works

- The gate itself is real. With an explicit machine/operator, `maybeActivateCropWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1463-1543`) calls `activateOperationWorkOrder` (`registry-work-order-activation.ts:60`), which checks machine serviceability/condition/grounding/delivery (107–141), operator existence and fatigue/certification gates (150–240), fleet capability (561–601), and then **machine/operator slot availability** (690–723). A busy machine or operator returns `MACHINE_BUSY`/`OPERATOR_BUSY`, and the fallback at 1527–1542 queues the order instead of activating it.
- With no explicit machine/operator, `bindRunnableCropWorkOrder` (`registry-work-order-zones.ts:269-369`) loops free machines/operators, calls the same gated activator, and queues at line 345 when every slot is taken. The `--seed 1` probe `probes/out-binding.json` confirmed the second planting order returned `QUEUED` with `queuedReason:'OPERATOR_BUSY'`, `workOrderStatus:'queued'`, and no machine/operator bound.
- A `proposed` order created by `start_work_order` can be activated later: `probes/out-orientation.json` shows `start_work_order` → `proposed`, then `activate_work_order` → `OK`, order `active` on `chisel_plow_12ft`. The activation tool is provider-visible.

## What is broken or missing for an AI agent

- **The gate protects the slot, not the seed.** As shown in Stage 4, a `QUEUED` result from this very gate still triggers seed consumption in its caller. The gate advertises `workOrderStatus:'queued'` but the seed is already gone.
- **Round-limit closure can make the gate's answer stale inside the same tool call.** `invokeTool` (`runner/dispatcher.ts:811-822`) calls `closePhaseAtRoundLimit` after the handler returns; that function (lines 643–702) calls `advanceInteractivePhase`, which runs a scheduler tick. In `--seed 1` `probes/out-round-limit.ts`, the envelope reported `code:'QUEUED'`, `workOrderStatus:'queued'`, `queuedReason:'MACHINE_BUSY'`, while the committed order was already `active` on `chisel_plow_12ft`/`W-1` and the clock had advanced to afternoon. The envelope's `stateHash` matched the new state (rebuilt at `envelopeAfterBudgetClosure:705-717`), but the `data` payload was from before the tick. An agent reading `workOrderStatus` will plan around a queue that no longer exists.
- **Capability gap in the gate's fallback selector:** `bindRunnableCropWorkOrder` picks the first free machine by id sort (`registry-work-order-zones.ts:286-295,324-340`); a `plant` order bound to `chisel_plow_12ft` (a tillage implement) passes because capability is checked only for spray/harvest (`registry-work-order-activation.ts:580-601`).

## Fix

1. After `closePhaseAtRoundLimit` in `runner/dispatcher.ts:814`, re-read any `workOrderId` in `result.data` from the post-tick state and overwrite `workOrderStatus`/`queuedReason` before building the envelope (or defer the closure to the next call).
2. Filter `bindRunnableCropWorkOrder` and scheduler auto-dispatch candidates by catalog capability for the operation (F3).
3. Keep the seed debit out of the gate's caller until binding (F1).

## Evidence citations

`src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder:1463-1543`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder:60,690-723`; `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder:269-369`; `src/farmbench/runner/dispatcher.ts#invokeTool:811-822`, `#closePhaseAtRoundLimit:643-702`, `#envelopeAfterBudgetClosure:705-717`; `--seed 1` probes `out-binding.json`, `out-round-limit.json`, `out-orientation.json`.

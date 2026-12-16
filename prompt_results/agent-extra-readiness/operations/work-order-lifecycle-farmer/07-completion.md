# Stage 7 — Completion

Question: does `completeWorkOrder` settle exactly once and fix the order as terminal?

## What works

- **source-verified** `completeWorkOrder` (work-orders.ts:1523-1535) requires
  `progressPct >= 100`, returns the input unchanged when already complete, otherwise
  `assertTransition(order, 'complete')` and releases machine/operator while keeping
  `lastMachineId` for audit.
- **source-verified** the tool registry's verify action is the live caller
  (`tools/registry/scheduler.ts:852,891`), composing create → reserve → activate → advance →
  complete in one handler.
- **source-verified** the engine's `advanceWorkOrder` is the only progress writer and is
  bounded by coverage/acres invariants (`assertCoverageInvariants`, work-orders.ts:1449).

## Gaps

- `completeWorkOrder` is a pure status transition; the actual settlement (crop completion,
  lots, pay) lives in other subsystems, so "settle exactly once" is not provable from this
  function alone. A double completion returns the same order (safe), but a caller could
  settle the downstream effect twice on the same order id.

## Fix

- Stamp a `settledTick`/`settlementId` on completion and have downstream settlement key on it
  (or assert the order was not already complete before settling).

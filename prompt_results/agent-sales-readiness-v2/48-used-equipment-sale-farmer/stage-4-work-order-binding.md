# Stage 4 - Work-order binding

Question: `MACHINE_IN_USE` - does a bound machine block sale explicitly, or only warn?

## What works

- `MACHINE_IN_USE` is a registered tool code (`src/farmbench/tools/tool-codes.ts:328`).
- The direct sale checks `boundMachineIds(state.workOrders).includes(machineId)` and returns `MACHINE_IN_USE` before any quote, ledger entry or removal (`src/farmbench/tools/registry/machinery.ts:1520-1528`).
- `boundMachineIds` is the live scheduler binding from persisted work orders (`src/farmbench/engine/scheduler/work-orders.ts:1761`), not a caller flag.
- The same guard appears on the auction path (`src/farmbench/tools/registry/machinery-auction.ts:57,179,411`) and on order cancellation (`machinery.ts:1348-1356`), so a machine cannot be sold out from under a live order through any outlet.
- It is a hard block, not a warning: the handler returns immediately with no state change.

## What is broken or missing

- No defect found. The check covers work orders in `state.workOrders`; a machine referenced only by a stale or archived order is not blocked, which is correct because it is no longer live.

## Fix

No fix required.

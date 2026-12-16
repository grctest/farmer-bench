# Stage 4 — Work-order binding

Question: `MACHINE_IN_USE`: does a bound machine block sale explicitly, or only warn?

## What works

- **source-verified** `sell_machine` refuses a machine bound to a work order with code `MACHINE_IN_USE`, the list of holding work-order ids, and `enablingTool: 'cancel_work_order'` (`src/farmbench/tools/registry/machinery.ts:1508-1530`).
- **source-verified** The binding test is `boundMachineIds(state.workOrders).includes(machineId)` plus `orderHoldsMachine(order)` for the reported ids, so a completed/cancelled order does not block.
- **source-verified** `cancel_machine_order` applies the same check before cancelling an undelivered order (`machinery.ts:1330-1350`), and the auction tools also refuse `MACHINE_IN_USE` (`machinery-auction.ts:60`, `:184`, `:420`).
- **source-verified** `MACHINE_IN_USE` is a published tool code (`tools/tool-codes.ts:318`).

## What is missing for an agent

- **source-verified** The refusal names `cancel_work_order` but not the alternative of waiting for completion, and does not say which field/operation the order is doing.
- **source-verified** There is no pre-sale readout of "which machines are bound"; the agent discovers it only by trying to sell or by reading work orders.

Fix: include the order operation/field in the block and publish a per-machine `boundWorkOrderIds` in the machinery readout.

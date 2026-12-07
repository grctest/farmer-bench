# Stage 4 — Work-order binding

`MACHINE_IN_USE`: does a bound machine block sale explicitly, or only warn?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Sell-machine check | `tools/registry/machinery.ts` (1486-1492) | source-verified | Blocks |
| Cancel-order check | machinery.ts (1317-1323) | source-verified | Blocks + enablingTool |
| Auction checks | `machinery-auction.ts` (55, 170, 405) | source-verified | Blocks |
| Bound ids | `scheduler/work-orders.ts#boundMachineIds` (1672) | source-verified | Works |
| Registered code | `tools/tool-codes.ts` (327) | source-verified | Works |

## Trace

`sell_machine` calls `boundMachineIds(state.workOrders).includes(machineId)` and returns `MACHINE_IN_USE` before quoting or posting. It is a hard block, not a warning. The auction paths apply the same check.

## Agent view

- **Works:** a machine in use cannot be sold.
- **Broken:** the `sell_machine` refusal data carries only `machineId`, while `cancel_machine_order` adds `enablingTool: 'cancel_work_order'`; the agent is not told how to clear the block (F48-1).
- **Fix:** add the enabling tool (and the binding work-order id) to the refusal data.

# Stage 4 — Work-order binding: does `MACHINE_IN_USE` block the sale or only warn?

## Design intent

`lat.md/machinery-labor.md#Machinery wear`: "a truck bound to another live haul order refuses the second bind" and machine availability gates binding. `lat.md/scheduler.md#Carry-over and resume`: paused orders carry forward with bounded auto-cancel and explicit resume rules. The question for the sale is whether a machine that a live order still holds can be sold out from under it.

## The binding authority

`src/farmbench/engine/scheduler/work-orders.ts`:

- `RESOURCE_HOLDING_STATUSES` (1759–1765) = `reserved`, `active`, `paused_weather`, `paused_operator`, `paused_zone_blocked`.
- `orderHoldsMachine(order)` (1778–1780) = `machineId !== null && status ∈ RESOURCE_HOLDING_STATUSES`.
- `boundMachineIds(orders)` (1798–1802) = every machine id held by such an order.

`sell_machine` calls `boundMachineIds(state.workOrders).includes(machineId)` (machinery.ts:1504) and returns:

```
code: 'MACHINE_IN_USE'
data: { machineId, workOrderIds: [...], enablingTool: 'cancel_work_order' }
```

The auction paths use the same predicate (`machinery-auction.ts` 57, 181, 445).

## What works

- This is an **explicit block**, not a warning, and it covers active plus every paused status that still holds the machine (weather, operator, zone-blocked). A paused order cannot be bypassed by selling the machine.
- The refusal names the holding order ids and a real enabling tool (`cancel_work_order` is registered by `schedulerToolEntries`, order 14), so an agent has a recovery path.
- `MACHINE_IN_USE` is a registered tool result code (`src/farmbench/tools/tool-codes.ts` 318), so the refusal classifies as a domain rejection rather than a harness error.
- The scheduler uses the same `boundMachineIds` for slot accounting (`scheduler/index.ts` ~785, 1264, 1717), so sale and dispatch agree on what "bound" means.
- The probe's sale of unbound opening machines succeeds, showing the gate is not over-broad.

## What is broken or missing for an AI agent

1. **Attachments and headers are not checked (Medium, M1).** A work order can bind a machine as `machineId` *and* a separately inventoried implement/header as `configuredAttachmentId` (work-orders.ts:479; set by `registry-work-order-activation.ts:1094`; activation checks it at 1023–1028 through `boundAttachmentIds` at work-orders.ts:1805–1815). `sell_machine` checks only `boundMachineIds`, so an agent can sell the header or implement that an active or paused order is using. The combine stays bound, the attachment disappears, and dispatch later fails capability resolution (`machine-capability.ts` header resolution ~839–876).
2. **`proposed` orders keep a machine reference but do not hold it (Low, L4).** `createWorkOrder` stamps `machineId` on a `proposed` order (work-orders.ts ~643), and `proposed` is not in `RESOURCE_HOLDING_STATUSES`, so the machine can be sold. The proposal remains pointing at a missing machine and can never activate; no refusal or cleanup is offered.
3. **An open shop job is not guarded (Low, L3).** `openRepairJob` marks the machine `outOfService` and is paid up front; `sell_machine` does not check it. `completeRepairJob` (shop.ts:426–466) maps over machines by id, finds none, marks the job complete, and silently strands the prepaid repair.

## How to fix

- In `sell_machine` (and the auction list/relist/settle entries), extend the binding check to `boundAttachmentIds(state.workOrders)` and to order `configuredHeaderId`/`effectData.headerId`; return `MACHINE_IN_USE` with the holding order ids and `enablingTool: 'cancel_work_order'` (or `pause_work_order` if the order should survive).
- Either block on any non-terminal order that references the machine (`proposed` included, enabling `cancel_work_order`) or cancel such proposals atomically on sale.
- Refuse a sale while `shop.jobs` has an open job for the machine (`enablingTool: 'manage_shop'`), or refund/transfer the job.

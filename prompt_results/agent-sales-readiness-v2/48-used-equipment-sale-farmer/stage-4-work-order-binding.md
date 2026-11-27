# Stage 4 — Work-order binding

A bound machine blocks sale explicitly with `MACHINE_IN_USE`; the work-order binding is live rather than advisory.

## What works

- `sell_machine` checks `boundMachineIds(state.workOrders).includes(machineId)` and returns `MACHINE_IN_USE` before computing any quote or posting cash (`src/farmbench/tools/registry/machinery.ts:541-546`). The machine is left untouched.
- `MACHINE_IN_USE` is a registered canonical code (`src/farmbench/tools/tool-codes.ts:282`), so the dispatcher maps it to a stable agent-visible status.
- `boundMachineIds` (`src/farmbench/engine/scheduler/work-orders.ts:1253-1265`) derives the set from live work orders; auction listing uses the same guard (`machinery-auction.ts:51-53`).

## What is broken or missing for an AI agent

- **The rejection carries no enabling tool or bound order id.** Result data is `{machineId}` only (`:545`), so an agent that hits the block is not told which work order must be paused/cancelled or how.
- A machine that is `outOfService`/`readyTick`-blocked by repair (`:242-249`) is not blocked from sale; the persona may sell a machine mid-repair and lose the repair spend.
- `lienSaleGuard` is called first (`machinery.ts:526-540`) and can return `SALE_REQUIRES_LIEN_RELEASE`, but `lienSaleGuard` is documented as a no-op until a pledge writer exists (`src/farmbench/engine/lender.ts:482-496`), so the covenant path is inert.

## How to fix

- Echo the blocking `workOrderId` and `enablingTool:'pause_work_order'` in `MACHINE_IN_USE` result data.
- Add an explicit `REPAIR_IN_PROGRESS` gate when `outOfService`/`readyTick` is set, with `enablingTool:'repair_machine'` status read.
- Document the covenant seam as intentionally inert, or wire a pledge writer before relying on it.

## Evidence

Source-verified: `tools/registry/machinery.ts:526-546`; `tool-codes.ts:282`; `scheduler/work-orders.ts:1253-1265`; `machinery-auction.ts:51-53`; `lender.ts:482-496`. Runtime probe unavailable (F-08).

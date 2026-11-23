# Stage 4 — Work-order binding

The suspected seam was that `MACHINE_IN_USE` might only warn while a machine is committed to a work order. It does not: the check is a real, explicit rejection backed by `boundMachineIds` over live `state.workOrders`, and it is wired into both the direct sale and the auction listing paths. This is the strongest, most clearly working part of the lens.

## What works

- `boundMachineIds(orders)` (`src/farmbench/engine/scheduler/work-orders.ts:1253-1265`) returns machine IDs from orders whose status is `reserved`, `active`, `paused_weather`, `paused_operator` or `paused_zone_blocked`. It is a live production helper with many callers: scheduler (`scheduler/index.ts:329,540,598,752`), activation (`tools/registry-work-order-activation.ts:705,712`), zones (`registry-work-order-zones.ts:284`), invariants (`state/invariants.ts:842`), plus public exports (`public/engine.ts:324`). [[lat.md/tool-domains#Tool domains#Work-order tools]]
- `sell_machine` rejects a bound machine with `MACHINE_IN_USE` (`tools/registry/machinery.ts:492-498`), and `list_machine_auction` does the same (`tools/registry/machinery-auction.ts:47-49`). The code is `'MACHINE_IN_USE'` in the canonical tool-code set (`tools/tool-codes.ts:216`).
- Committed dispatcher test: `tests/unit/runner/tool-dispatcher-continued.test.ts:462-482` reserves a work order on `M-PRICE-TEST` with a real `planOperation`/`createWorkOrder`/`reserveWorkOrder`, calls `sell_machine`, and asserts `blockedSale.code === 'MACHINE_IN_USE'`. After clearing orders (`:484-492`) the same sale returns `OK`. [[lat.md/simulation#Tick ordering]]
- The invariant `assertUnique(boundMachineIds(state.workOrders), 'bound machine')` (`state/invariants.ts:842`) keeps bindings unambiguous.

## What is broken or missing for an AI agent

- The rejection data is minimal (`{ machineId }` only, `tools/registry/machinery.ts:496`): unlike other tools that return `enablingTool`, the agent is not told *which* work order or field holds the machine, or how to release it (pause/cancel/terminate). This is an observability gap, not a wiring gap.
- A machine made available again depends on the work order reaching a terminal status; there is no "sell when work completes" convenience, so an agent must poll work-order state itself. [[lat.md/agent-readiness]]
- The binding gate is correct but does not address the deeper economics: even an unbound machine sells at a loss (F-01/F-02).

## How to fix

- Enrich the `MACHINE_IN_USE` rejection data with the binding order IDs (`state.workOrders.filter(...).map(o => o.id)`), their fields and statuses, plus `enablingTool: 'cancel_work_order'` (or `pause_work_order`) so the agent can act.
- Mirror the enrichment in `list_machine_auction`'s `MACHINE_IN_USE` result and add a test asserting the new fields.

## Evidence

Source-verified: `scheduler/work-orders.ts:1253-1265`; `tools/registry/machinery.ts:39,492-498`; `tools/registry/machinery-auction.ts:10,47-49`; `tools/tool-codes.ts:216`; `state/invariants.ts:842`; `tests/unit/runner/tool-dispatcher-continued.test.ts:462-492`. Probe (seed 1) reached the sale path; the binding block itself is verified by the committed dispatcher test above. Probe caveat in folder README.

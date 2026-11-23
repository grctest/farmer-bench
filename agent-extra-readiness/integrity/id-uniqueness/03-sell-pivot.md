# Stage 3 — Sell pivot

## Question

Can an agent shrink the id collections through the public tool surface, and are freed ids actually released for reuse?

## Intended contract (docs)

`lat.md/tool-catalog.md#Money and risk` and `#Machinery and labor` list `sell_product`, `sell_machine`, `cull_livestock` and `rehome_livestock` as real state-mutating tools. `lat.md/livestock.md#Herds` says `get_herd_status` publishes care ages, and `lat.md/machinery-labor.md#Acquisition and auctions` says machines can be sold, with `sellMachine` moving ownership. `lat.md/agent-readiness.md#V3 findings remediation` says V3 recorded `array.length + 1` collisions after sell/re-buy pivots.

## What works

- `sell_machine` is live and guarded: `src/farmbench/tools/registry/machinery.ts#sell_machine:441-462` rejects `MACHINE_IN_USE` when `boundMachineIds(state.workOrders)` includes the id (line 456). `src/farmbench/engine/equipment-acquisition.ts#sellMachine:26-43` filters the machine out of `machinery.machines` and credits resale proceeds to cash.
- In probe P2, `sell_machine {machineId:'M-11'}` returned `OK` with `proceedsCents 276000`, `commissionCents 9000`, `transportCents 15000`, and `machinery.machines` shrank from 11 back to 10.
- Herd exit is live: `cull_livestock` (`src/farmbench/tools/registry/animal-care.ts:594`) calls `removeHead` (`animal-care.ts:104-135`), and when `remaining <= 0` (line 133) the herd is removed via `state.livestock.filter` (line 134). Probe P1: culling `H-001` returned `OK`, `remainingHead: 0`, and `livestock` went from `[H-001,H-002]` to `[H-002]`.
- Settlement is real: both sell paths post balanced ledger entries and update `finance.cashCents` (e.g. `equipment-acquisition.ts:38-41`, `animal-care.ts#recordSale`).

## What is broken or missing for an AI agent

- **Freed ids are immediately reusable without any retirement record.** After cull/sell, nothing marks `H-002` or `M-11` as retired; `removeHead` and `sellMachine` only filter arrays. The next mint derives its id from the now-shorter array length, so the freed id is handed out again (stages 4 and 6).
- **`sellMachine` run-time guard checks only active work orders.** `boundMachineIds` (`work-orders.ts:1253-1264`) includes `reserved`, `active` and `paused_*` statuses only. A machine referenced by a `complete`/`cancelled`/`failed` work order is sellable, so historical references are left dangling (stage 6).
- **The documented engine helpers are not the live path.** `equipment-acquisition.ts#buyMachine:7` and `#sellMachine:26` are marked `@intentional-unwired` and have no production caller (only `tests/unit/engine/equipment-labour-input-safety-wellbeing.test.ts`). The live sell is the tool handler in `machinery.ts:441`; `lat.md/machinery-labor.md#Acquisition and auctions` documents the unwired helpers as the ownership move.

## Fix

1. Introduce a persistent `nextIdSequence` per entity kind in `FarmState`; on removal, do not decrement it. Have `buyLivestock`/`buy_machine` mint from the counter, never from `array.length + 1`.
2. Have `sell_machine` reject when any work order (including terminal-status ones) references the id, or rewrite those historical references to a tombstone id.
3. Either wire `buyMachine`/`sellMachine` into the tool handlers or update `lat.md/machinery-labor.md#Acquisition and auctions` to name the live tool handlers.

## Evidence citations

`--seed 1` probe `pivot.ts` P1 (`cull: OK, remainingHead 0, afterCull [H-002]`) and P2 (`sell: OK, proceeds 276000, afterSell 10 machines`); `src/farmbench/tools/registry/machinery.ts#sell_machine:441-462`; `src/farmbench/engine/equipment-acquisition.ts#sellMachine:26-43`; `src/farmbench/tools/registry/animal-care.ts#removeHead:104-135`; `src/farmbench/engine/scheduler/work-orders.ts#boundMachineIds:1253-1264`; `lat.md/agent-readiness.md#V3 findings remediation`.

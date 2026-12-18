# Stage 3 — Executed (dispatch, handler, idempotency, scheduler)

**Gate.** Dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

**Stage result: Pass with defect** — the loop executes, but NEW-01's root cause (standing credited at placement, not at delivery) lives here.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Dispatch validation + normalization | `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys:354`; `runner/dispatcher.ts#invokeToolCore` (per `lat.md/tool-domains.md`) | source-verified |
| Handler reached | `inputs.ts:165-486` calls `placeInputOrder` at :395-418 | source-verified |
| State mutated synchronously | `input-market.ts:851-1024`: scheduled item, ledger, seed lot, standing credit | source-verified |
| Standing credit at placement | `input-market.ts:977-986` → `input-supplier-standing.ts#withSupplierSettlementStanding:19-49` | source-verified → NEW-01 |
| Idempotency keys | `input_supplier_settled:<orderId>` (`input-supplier-standing.ts:9-11,26-28`); `input_supplier_cancelled:<orderId>` (`input-market.ts:454-475`) | source-verified |
| Delivery runs in tick | `deliverDueInputOrders:1050-1135` gated to morning; called `market-system.ts:987`; `tick.ts#runTick:102-104` runs all systems | source-verified |
| Cancel path reachable by public tool | `cancel_input_order` `inputs.ts:489-512` → `cancelInputOrder:396-511` | source-verified |
| Observer of late delivery | `input-market.ts:1117-1131` `NOTICE-INPUT-LATE-<orderId>`; `inputs.ts:429-471` `INPUT_ETA_REVISED` | source-verified |
| Seed consumption path | `input-market.ts#requireSeedInventoryForPlantOrder:1421-1483`, `#consumeSeedInventoryForPlantOrder:1489-1548` (work-order id once-key) | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `order_input` (action `order_input`, `inputs`, M/A/E) and `cancel_input_order` (action `cancel_input_order`, `inputs`, M/A/E). Dispatch rejects `dry_run` outside `DRY_RUN_DOMAINS` per `lat.md/tool-domains.md`; `inputs` is not in that list, so no dry-run path is advertised here.
- **Registration and availability predicate.** As stage 2: one entry each, admitted in M/A/E, no placeholders, no alias shadow entries for these names.
- **Handler.** `inputs.ts#invoke`: product/supplier resolution, refuge and seed options, COD, `placeInputOrder`; returns `result` directly or attaches an ETA-revision notice on a rationed/short fill. `cancel_input_order` validates `orderId` then calls `cancelInputOrder`.
- **Engine mutation.** `placeInputOrder`: standing read at :686-690, availability at :691-704, shocks/strike :705-797, service-fee price :798-803, cost/discount :804-849, ledger :921-933, scheduled item :907-920, then standing credit :977-986. `cancelInputOrder`: refund/fee ledger :424-453, flat `−1` standing dock :454-475, cancel marker and notice :484-500.
- **Scheduler/Night caller.** `deliverDueInputOrders` commits inventory, clears the scheduled item and posts inventory/prepaid at :1078-1132; called only from the market system's morning branch (`market-system.ts:987`). No standing write on delivery.
- **Persisted state and invariants.** `state.scheduled[]`, `state.inventory[]`, `state.ledger.postings`, `state.finance.cashCents`, `state.reputation.counterparties`, `programsState.applications`; `tick.ts:109,117` and `invariants.ts` hub after every tick.
- **Observation/alert.** `SEED_REFUGE_SHORTFALL` notice (`input-market.ts:954-966`), `INPUT_ETA_REVISED` (`inputs.ts:451-470`), `INPUT_ORDER_CANCELLED` (`input-market.ts:490-500`), `INPUT_DELIVERY_LATE` (`input-market.ts:1117-1131`), and `SEED_INVENTORY_SHORTAGE` alerts (`input-market.ts:1574+`).
- **Ledger/NAV settlement.** Placement debits `prepaid_expenses` / credits `cash`; delivery debits `inventory` / credits `prepaid_expenses`; cancellation debits `cash` (refund) and optionally `marketing` (restocking fee) / credits `prepaid_expenses`. All postings balanced via `postLedgerEntry`.
- **Exact source symbols.** `runner/dispatcher.ts#invokeToolCore`, `tools/registry-types.ts#normalizeToolArgKeys`, `tools/registry/inputs.ts#inputsToolEntries`, `engine/input-market.ts#placeInputOrder`, `#cancelInputOrder`, `#deliverDueInputOrders`, `engine/input-supplier-standing.ts#withSupplierSettlementStanding`, `#inputSupplierSettlementKey`, `engine/market-system.ts` morning call site, `engine/tick.ts#runTick`.
- **Evidence class.** source-verified; runtime not re-probed. No dispatcher call was executed in this audit.

## Assessment

- Executed: **Pass** — validation/normalization lead to the real handlers; state and ledger mutate; delivery is driven by a real morning system; markers make re-delivery/re-cancel no-ops.
- Defect: **NEW-01 (High)** — `withSupplierSettlementStanding` is invoked at placement (`input-market.ts:977-986`) while cancellation only docks a flat `−1`; the credit is therefore not tied to settlement. See findings-and-fixes.md for the exact fix.

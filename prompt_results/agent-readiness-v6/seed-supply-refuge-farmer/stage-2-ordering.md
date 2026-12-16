# Stage 2 — Ordering

Verdict: **fully functional**
Evidence: source-verified; no runtime probe.

## Question
Does `order_input`/`cancel_input_order` admit product/quantity aliases, supplier selection, delivery timing, full prepaid total, seed deposit/restocking share, partial fills and refunds?

## Trace

| Element | Value |
|---|---|
| Public tool/action | `order_input` (inputs, order 51), `cancel_input_order` (inputs, order 51.2) |
| Registration | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (`inputs.ts:156-158`, `490-492`) |
| Schema | `inputActionSchema('order_input')` from `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`/`#toolArgSchema`; `product`/`item`, `quantity`/`qty`, supplier, delivery, refuge and seed-lot keys are normalized by `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` and validated by `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Handler | `src/farmbench/tools/registry/inputs.ts` `order_input` invoke → `src/farmbench/engine/input-market.ts#placeInputOrder`; cancel → `src/farmbench/engine/input-market.ts#cancelInputOrder` |
| Engine mutation | `placeInputOrder` requires positive safe-integer quantity, supplier category match, computes lead days (`next_morning` 1, `weekly_slot` 7, else 3), applies stock caps, supplier strike/price-shock draws, supply-shock rationing and macro coupling, posts `prepaid_expenses` debit / `cash` credit, appends a `input_delivery` scheduled item with a minted `L-PO-…` inventory lot id and optional `seedLot`/`specialtyIdentity` |
| Delivery | `src/farmbench/engine/input-market.ts#deliverDueInputOrders` runs only in the morning phase, catches up overdue orders with an `INPUT_DELIVERY_LATE` notice, posts `inventory` debit / `prepaid_expenses` credit once and removes the scheduled item; a second pass cannot re-deliver because the item is gone and a pre-existing lot id throws |
| Cancel/refund | `cancelInputOrder` refunds the prepaid total less the seed restocking fee (`src/farmbench/engine/specialty-contracts.ts#seedOrderCancellationFeeCents`), returns `INSUFFICIENT…`-style codes for unknown/non-input orders, removes the schedule item and files `INPUT_ORDER_CANCELLED` |
| Deposit | `src/farmbench/engine/input-market.ts#seedOrderDepositCents` = 10% of order cost for `seed`, 0 otherwise (`src/farmbench/engine/input-market.ts#SEED_ORDER_DEPOSIT_PCT`); reported as `depositCents`, and the restocking fee is the same share so deposit and fee are one number |
| Partial fill | `fulfillable < quantity` returns `PARTIAL_FILL`; the scheduled item and the prepaid posting carry the filled amount only |
| Persisted state | scheduled `input_delivery`; ledger; `programsState.applications` cancellation marker; notices |
| Observation/alert | order result carries `etaTick`, `costCents`, `unitPriceCents`, `depositCents`, `rationingPct`, `fulfilledQuantity` |
| Ledger/NAV | prepaid asset until delivery, then inventory at the same cents; cash falls once; `inputOrdersInTransitCents` exposes the prepaid balance |
| Invariant | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (ledger cash agreement) |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass (inputs domain always available; cash and supplier policy are the only gates); Executed pass; Effective pass; Observable pass; Settled pass (delivered once); Repeatable pass (second order gets a fresh `PO-` id from the ledger length).

## Residual
Order ids derive from `state.ledger.postings.length + 1` (`PO-…`), so uniqueness depends on the monotonic `POST-` sequence surviving rollback; no duplicate-id defect was found in the dispatcher's commit-on-success model, but this is the coupling to watch.

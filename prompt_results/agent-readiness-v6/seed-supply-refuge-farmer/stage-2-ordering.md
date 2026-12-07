# Stage 2 — Ordering

Trace `order_input` and `cancel_input_order`: aliases, supplier/variety selection,
delivery timing, full prepaid total, seed deposit, partial fills, refunds.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `inputsToolEntries` in `src/farmbench/tools/registry/inputs.ts:154`; `order_input` order 51, `cancel_input_order` order 51.2 |
| Reachable | Pass (source) | Phase `M/A/E`; requires catalog product + supplier; cash gate |
| Executed | Pass (source) | Handler → `placeInputOrder` (`input-market.ts:595`); cancel → `cancelInputOrder` (`input-market.ts:395`) |
| Effective | Pass (source) | Prepaid debit + cash credit posted; scheduled delivery carries quantity/cost |
| Observable/recoverable | Pass (source) | Specific codes `UNKNOWN_ID`, `VALIDATION_ERROR`, `STOCK_OUT`, `INSUFFICIENT_FUNDS`, `COD_REQUIRED`, `PARTIAL_FILL` |
| Settled/durable | Pass (source) | Delivery posts inventory debit / prepaid credit (`input-market.ts:1076`) |
| Repeatable/economical | Not re-probed | Persona profitability not established |

## Trace

- **Tool/schema.** `order_input` reads `product|item`, `quantity|qty`,
  `supplier|supplier_id`, `variety|varietyId|variety_id`, `deliveryDay|delivery_day`,
  refuge keys and seed-lot keys (`inputs.ts:165-364`). `cancel_input_order` reads
  `orderId|order_id|order`.
- **Registration/availability.** `inputs.ts:154`; phase `M/A/E`; schema via
  `inputActionSchema` (`inputs.ts:56`) over generated fallback keys.
- **Handler.** `placeInputOrder` validates positive safe-integer quantity
  (`input-market.ts:616`), supplier category coverage (623), seed refuge gate (635),
  and cash sufficiency (839).
- **Engine mutation.** Lead time from supplier delivery policy (654); order id
  `PO-<n>` from ledger length (850); scheduled `input_delivery` item (906); ledger
  `prepaid_expenses` debit / `cash` credit (920).
- **Scheduler/Night caller.** `deliverDueInputOrders` is called from the markets
  system at `src/farmbench/engine/market-system.ts:861`, which posts
  inventory/prepaid settlement and catches up late orders with a notice.
- **Persisted state/invariants.** Scheduled item holds `seedLot` and
  `specialtyIdentity`; delivery rejects a duplicate inventory lot id
  (`input-market.ts:1071`).
- **Observation/alert.** `INPUT_ETA_REVISED` on short fill (`inputs.ts:465`);
  `INPUT_DELIVERY_LATE` on catch-up (`input-market.ts:1124`).
- **Ledger/NAV.** Prepaid until delivered, then inventory at the paid amount.
- **Seed deposit.** `seedOrderDepositCents` = 10% (`input-market.ts:311`),
  reported in the result; forfeited on cancellation via
  `seedOrderCancellationFeeCents` (`input-market.ts:421`).
- **Refunds.** `cancelInputOrder` refunds prepaid less fee and docks supplier
  standing once (`input-market.ts:395-509`).
- **Evidence class.** source-verified.

## Notes

The seed deposit is not a separate posting: it is a share of the prepaid total and
becomes a restocking fee only on cancellation. That is internally consistent, but
the agent cannot pre-commit a deposit without paying the whole order. Stage
verdict: **implemented, runtime not re-probed.**

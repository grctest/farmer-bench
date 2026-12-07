# Stage 7 — Settlement ticket

Trace cash or receivable posting and any buyer-standing effect for each species.

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Ledger entries | `registry-livestock-sales.ts` (1343-1376) | source-verified | Works |
| Cash vs receivable | 1345 (`pickupItem === null ? 'cash' : 'receivables'`) | source-verified | Works |
| Book-value offset | 1350-1370 (`inventory`, `livestock_sales`, `livestockSaleBookValueEntries`) | source-verified | Works |
| Buyer standing | 1378-1397 `recordSaleReputation(...,'processor',...)` | source-verified | Works |
| Cash refresh | 1381-1387 | source-verified | Works |

## Trace

A spot young-stock sale debits cash and credits livestock_sales against the inventory book value. A processor pickup books a receivable and schedules the pickup instead. Reputation is recorded against the `processor` counterparty for both.

## Agent view

- **Works:** one settlement posts revenue, book value, inventory and standing.
- **Broken:** cash realisation for the processor channel depends on later receivable collection, which is outside this lens.
- **Fix:** none in scope.

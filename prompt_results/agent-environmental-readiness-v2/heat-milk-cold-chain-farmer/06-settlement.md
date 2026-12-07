# Stage 6 — Settlement

Milk sales, revenue, and the realized cost of dumps.

## What works

- Milk sale runs through the shared outlet gate, so a refused load pays zero at the posted `MILK_OUTLET_DISPOSAL_COST_CENTS` disposal cost ([[src/farmbench/engine/dairy-operations.ts#milkOutletBlock]]).
- Full dumps post a loss against `livestock_sales` on the Night tick, so the cost is realized in the ledger, not hidden.
- Collect books milk at catalog value and pricing waits for settlement (`milkCollectValueCents`, `milkSettlementValueCents`), keeping one multiplier.

## What is broken or missing

- Partial dumps post no loss, so the realized cost of the most common warm-tank case is missing from settlement (F-H2).
- Milk spoilage after hours uncollected (`milkSpoilageShare`, [[src/farmbench/engine/dairy-operations.ts#milkSpoilageShare]]) has no live caller found in `src/`, so a warm tank left uncollected does not spoil the lot it should.

## How to fix

Post the graded dump loss and wire `milkSpoilageShare` into the Night settlement for uncollected warm milk. See F-H2 and F-L1.

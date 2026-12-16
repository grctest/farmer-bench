# Stage 6 — Settlement

Question: are smoke-damaged grades and spoilage reflected in delivered bushels and revenue?

## What works

- **source-verified** the loss path reduces both lot quantity and lot value and posts the
  inventory credit, so delivered bushels and the inventory book agree.
- **source-verified** `effectiveGradeForLot` is the single grade authority at every outlet, and
  `market-sale-paths.ts#settledLotPriceCents` prices the grade through the canonical discount
  table, so smoke-damaged/sample grain settles for less wherever it is sold.
- **source-verified** the elevator ticket (`buildSettlementTicket`) shows the grade-based
  discount lines, and a refused lot pays zero.

## Gaps

- A smoke-damaged lot is not refused outright (only sample grade at the elevator) and there is no special smoke-damage discount band; it falls through the normal grade haircut.
- The dust-fire ledger entry hits `losses`/`inventory` immediately, while the sale later books less revenue, so the agent sees the loss twice in the P&L narrative (once as loss, once as lower revenue) though not double-counted in cash.

## Fix

- Add a `smoke_damaged` grade to `GRADE_DISCOUNTS` so the price path is explicit rather than a fallback, and document the two-stage accounting in the tool result.

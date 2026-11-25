# Stage 7 — Settlement ticket

The settlement writes real cash or receivables, removes inventory book value, posts a `livestock_sales` margin and moves reputation. The success-time standing write still targets the `reputation.counterparties.processor` seam; unlike in v1 that seam is now read by the cull-quote observation slice, but it still does not change gate-relevant buyer terms for product sales.

## What works

- Ledger posting is real and double-entry: `cash` (spot) or `receivables` (processor pickup) debit, `inventory` credit for book value removed, and `livestock_sales` credit/debit for the margin (`src/farmbench/tools/livestock/registry-livestock-sales.ts:826-878`). `finance.cashCents` is recomputed from the ledger via `accountBalanceCents` (`:874-878`).
- Processor receivables are scheduled and collected by the nightly processing settlement path ([[lat.md/enterprise-economics#Chains and sale paths]]; `src/farmbench/engine/market-system.ts` `settleDueProcessing`).
- Buyer standing: success calls `recordSaleReputation(state,'processor',revenueCents)` (`registry-livestock-sales.ts:883-890`; `src/farmbench/engine/reputation.ts:154-161`). The `processor` score is now read by `buildSalesObservationSlices` for cull quotes (`observe-views.ts:550-564`) and published in `buyerStanding.counterparties` (`:689-698`).
- Residue rejection writes the gate-relevant `marketSalePaths.counterpartyStanding.livestock_buyer` seam (`registry-livestock-sales.ts:308-373`), so a failed sale genuinely worsens future terms.

## What is broken or missing for an AI agent

- **Success standing is only partly useful.** A successful calf sale raises `reputation.counterparties.processor`, which feeds the cull read quote in observation but is not the `marketSalePaths.counterpartyStanding` seam used by direct-channel/contract gates ([[lat.md/marketing-channels#Direct channels]]). A season of honest calf sales cannot unlock better product-sale terms.
- **No grade/reputation breakdown in the result.** `sell_product` result data exposes `productQualityMultiplier`, `welfareMultiplier` and `priceCentsPerUnit` but not the `gradeMultiplier` or the standing delta applied (`:860-890`), so an agent cannot self-reconcile the quote.
- **Receivable timing is hidden.** A processor-pickup sale credits `receivables` with an effective pickup day of `state.clock.day + 14` (`:801-806`); the agent sees `revenueCents` immediately but not the collection date.

## How to fix

- Mirror successful product sales into `marketSalePaths.counterpartyStanding` for the buyer and read it in the sale-gate price multiplier; keep the rejection penalty path as-is.
- Echo `gradeMultiplier`, `standingDelta`, `payoutAccount` and `collectionDay` in `sell_product` result data and in `sales.saleableLots`.

## Evidence

Source-verified: `registry-livestock-sales.ts:308-373,801-806,826-890`; `reputation.ts:154-161`; `observe-views.ts:550-564,689-698`. Runtime probe unavailable (F-09).

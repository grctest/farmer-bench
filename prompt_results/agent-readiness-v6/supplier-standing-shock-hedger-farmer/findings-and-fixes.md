# Findings and fixes

Ranked by severity. Every finding is source-verified against the current tree.

## High - SUP-02: "substitution" inflates the scarce product instead of substituting

- Severity: **High**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity` (lines 200-233); callers `src/farmbench/engine/input-market.ts:733-739`, `src/farmbench/tools/registry/market-input-quote.ts:152-159`, `src/farmbench/engine/supply-shocks.ts:454-460`.
- Why: when a shock publishes substitutes, the helper adds a flat 50% recovery to the rationing allowance. It never selects a substitute SKU, checks its availability, consumes its stock, or applies its price. The farm receives extra units of the rationed product and pays the rationed product's price. This mints physical input inventory and defeats both the rationing cap and the "without inflating quantity or price" strategy.
- Exact fix: replace the flat recovery with an explicit substitution step that (1) chooses a published substitute product, (2) checks its persisted stock/availability, (3) consumes or schedules that product, and (4) prices it at its own quote. Keep the original product's rationed cap unchanged. If no substitute stock exists, return `shortfallQuantity` with no recovery.
- Positive regression: shock rations feed to 40%, substitute has 100 units in stock; order 100 units; assert 40 units of the original plus at most 60 units of the named substitute, each priced separately, and substitute stock falls once.
- Negative regression: same shock with zero substitute stock; order 100; assert exactly 40 units of the original, no phantom recovery and no substitute inventory change.

## Medium - SUP-01: input quote is a category-cap readout, not an order-specific fill

- Severity: **Medium**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` (lines 138-159); `src/farmbench/engine/input-market.ts#placeInputOrder` (lines 675-693).
- Why: the quote computes `available` from the whole category cap (`capUnits`) after standing, while an order fills `min(quantity, stock)` after the same standing factor. The prior report's literal "100% of cap vs 0.8 + 0.2 x standing" is no longer exact because the quote now applies standing at `market-input-quote.ts:150`; the residual mismatch is that a quote does not describe a specific order's fill and can overstate it. An agent cannot use `available` as a reliable per-order ceiling.
- Exact fix: expose both `categoryAvailable` and an order-size-aware `quoteFill(quantity)` that calls the same `inputAvailability(orderStock, quantity, supplierScore/100)` used by `placeInputOrder`, and label the cap explicitly.
- Positive regression: for quantity 100 and standing 50, quote fill equals the order's fulfilled quantity.
- Negative regression: quantity above persisted stock returns the same capped figure from quote and order.

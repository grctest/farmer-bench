# Findings and fixes

Ranked by severity. Every finding is source-verified against the current tree.

## High - SUP-02: "substitution" inflates the scarce product instead of substituting

- Severity: **High**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity` (lines 200-234); callers `src/farmbench/engine/input-market.ts:733-739`, `src/farmbench/tools/registry/market-input-quote.ts:152-156`, `src/farmbench/engine/supply-shocks.ts:454-460`.
- Why: when a shock publishes substitutes, the helper adds a flat 50% recovery to the rationing allowance. It never selects a substitute SKU, checks its availability, consumes its stock, or applies its price. The farm receives extra units of the rationed product and pays the rationed product's price. This mints physical input inventory and defeats both the rationing cap and the "without inflating quantity or price" strategy.
- Re-verified: `supply-shocks.ts:221-227` (flat `substituteRecoveryPct ?? 50` added to the allowance) and `:232` (`substituteUsed`); the scheduled order keeps the original `productId` and the inflated `quantity` and is prepaid at the original price (`input-market.ts:906-919`, `:920-932`) (source-verified).
- Exact fix: replace the flat recovery with an explicit substitution step that (1) chooses a published substitute product, (2) checks its persisted stock/availability, (3) consumes or schedules that product, and (4) prices it at its own quote. Keep the original product's rationed cap unchanged. If no substitute stock exists, return `shortfallQuantity` with no recovery.
- Positive regression: shock rations feed to 40%, substitute has 100 units in stock; order 100 units; assert 40 units of the original plus at most 60 units of the named substitute, each priced separately, and substitute stock falls once.
- Negative regression: same shock with zero substitute stock; order 100; assert exactly 40 units of the original, no phantom recovery and no substitute inventory change.

## Medium - SUP-01: input quote is a category-cap readout, not an order-specific fill

- Severity: **Medium**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` (lines 138-159); `src/farmbench/engine/input-market.ts#placeInputOrder` (lines 675-693).
- Why: the quote computes `available` from the whole category cap (`capUnits`) after standing, while an order fills `min(quantity, stock)` after the same standing factor. The prior report's literal "100% of cap vs 0.8 + 0.2 x standing" is no longer exact because the quote now applies standing at `market-input-quote.ts:150`; the residual mismatch is that a quote does not describe a specific order's fill and can overstate it. An agent cannot use `available` as a reliable per-order ceiling.
- Re-verified: quote `market-input-quote.ts:138-159` (`inputAvailability(orderStock, capUnits, supplierScore/100)`); order `input-market.ts:675-693` (`inputAvailability(orderStock, quantity, score/100)`); `inputAvailability` is `min(stock, requested) * (0.8 + 0.2 * reputation)` at `:176-183` (source-verified).
- Exact fix: expose both `categoryAvailable` and an order-size-aware `quoteFill(quantity)` that calls the same `inputAvailability(orderStock, quantity, supplierScore/100)` used by `placeInputOrder`, and label the cap explicitly.
- Positive regression: for quantity 100 and standing 50, quote fill equals the order's fulfilled quantity.
- Negative regression: quantity above persisted stock returns the same capped figure from quote and order.

## New findings (enhancement pass)

### NEW-01 (Low, source-verified) — `substituteUsed` claims a substitution that may not have happened

- File/symbol: `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity`
  (`:221-233`), `src/farmbench/engine/input-market.ts:1015-1016`,
  `src/farmbench/tools/registry/market-input-quote.ts:152-159`.
- Why: `substituteUsed` is `substitutes.length > 0 && recovery > 0`, independent of
  whether rationing actually bound or whether the recovery changed the delivered
  quantity. With `rationingPct: 100` (or a rationing plus recovery that reaches the
  desired quantity) the order delivers the full original product yet reports
  `substituteUsed: true`. The quote never publishes the field at all (its returned
  object at `market-input-quote.ts:182-221` has `substitutes` but no
  `substituteUsed`), so quote and order disagree about what the agent should expect.
- Exact fix: compute `substituteUsed` only when the pre-recovery allowance was below
  the desired quantity and recovery increased the delivered amount; include the
  substitute product id and recovered quantity in the result, and publish the same
  field in the quote.
- Positive regression: a shock rationing to 40% with published substitutes returns
  `substituteUsed: true` with the recovered quantity, and quote and order agree.
- Negative regression: `rationingPct: 100` with substitutes returns
  `substituteUsed: false` and the full original quantity.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| SUP-02 | Confirmed - flat recovery still inflates the scarce product at its own price |
| SUP-01 | Confirmed - quote still describes category availability, not an order fill |
| NEW-01 | New - `substituteUsed` can be true without an actual substitution |

Counts: 2 confirmed / 0 corrected / 0 invalidated / 1 new. Runtime not
re-probed; all dispositions are source-verified.

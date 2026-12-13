# Stage 4 - Price multiplier

Question: does `supplyShockPriceMultiplier` re-quote the affected input, and does it apply only to inputs rather than output commodities?

## Verdict

Fully functional for inputs; output commodities are not modelled at all (SS-1). The multiplier stacks active shocks, floors at 1 and is applied on the live input quote paths.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Function | `supply-shocks.ts#supplyShockPriceMultiplier` (110-125) | source-verified | Pass |
| Stacks active shocks | Multiplies each matching `record.priceMultiplier` (116-122) | source-verified | Pass |
| Never discounts | `Math.max(1, ...)` (123) | source-verified | Pass |
| Category/product filter | `supplyShockAffectsProduct` (126-140) | source-verified | Pass |
| Input order path | `input-market.ts:751` | source-verified | Pass |
| Input quote path | `market-input-quote.ts:83` | source-verified | Pass |
| Diesel/fuel path | `machinery.ts:1504` (diesel quote) | source-verified | Pass |
| Read context | `market-rhythm.ts:337-372` (`salePriceEffect: 'none'`) | source-verified | Pass (honest) |
| Output commodity category | `SupplyShockRecordState.category` union (`advanced-systems-state.ts:329-342`) has no crop/output member; the catalog has none either | source-verified | **Gap - SS-1** |
| Output sale price consults shocks | No: `spotQuoteForLot`/`settledLotPriceCents` never read shock records | source-verified | **Gap - SS-1** |
| Severity scales the multiplier | Ignored (112-123) | source-verified | **Gap - SS-2** |

## Trace

The multiplier walks the supplied records, keeps those active and matching the product's category (and optional product id), multiplies their published factors, floors the product at 1 and rounds to three decimals. It is consumed by the input-market order and quote paths and by the machinery diesel quote, so fuel and fertilizer purchases really cost more under a shock. It is never applied to the market close or any output sale, and the read context says so explicitly. The record's severity field does not enter the formula, so two shocks with the same definition but different severity quote identically.

## Findings

- **SS-1 (Medium)** - no output-commodity shocks; the sale-value half of the lens does not exist.
- **SS-2 (Medium)** - severity is display-only.

See [findings-and-fixes.md](./findings-and-fixes.md).

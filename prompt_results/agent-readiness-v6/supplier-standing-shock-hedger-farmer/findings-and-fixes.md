# Findings and fixes — the supplier-standing shock-hedger farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **None.** No prior folder; `rationedSupplyQuantity`, `supplyShockPriceMultiplier`, `withSupplierSettlementStanding`, `getInputSupplierReputationScore`, hold/clear tools and shock expiry were re-opened; standard-run shocks enabled via `runConfig.shockFrequencyMultiplier`.

## Still open

### SUP-01 — Medium — quote advertises uncapped 100% fill

**source-verified.** `inputMarketQuote` (`tools/registry/market-input-quote.ts:80-88`) computes `available` from `supplierOrderFill({ quantity: capUnits })` with `availabilityPct` defaulting to 100 and no `stockUnits`, while `placeInputOrder` applies `inputAvailability(orderStock, quantity, reputationScore/100)` (0.8 + 0.2 × score) and the persisted stock cap (`engine/input-market.ts:624-632`). At neutral standing the quote advertises 100% of the category cap but the order fills ~90%.

**Fix (exact symbol):** in `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`, pass `stockUnits` and `availabilityPct: getInputSupplierReputationScore(...)` to `supplierOrderFill`, mirroring `placeInputOrder`.

**Positive regression:** neutral standing and no stock; assert quote `available === Math.floor(cap × 0.9)` and that `order_input` fills exactly that; **Negative regression:** high standing with tight persisted stock; assert quote equals the stock-capped, standing-scaled amount, never the uncapped cap.


# Stage 5 — Rationing — supply-shock-pricing farmer

**Status: WORKS and reaches fills; substitute recovery can hide the cap.**

## What works
- `supplyShockRationingPct` (`engine/supply-shocks.ts:131-141`) takes the tightest active cap; `rationedSupplyQuantity` (`:180-213`) reports available/shortfall quantities and a `substituteUsed` flag. (**source-verified**)
- The order path actually consumes it: `engine/input-market.ts:663-686` reduces `stocked` to `fulfillable` and returns `STOCK_OUT` when availability hits zero; the read quote mirrors it via `supplierOrderFill` + `rationedSupplyQuantity` (`market-input-quote.ts:78-88`). (**source-verified**)
- `activeRationingShock` (`supply-shocks.ts:147-162`) ensures notices name only a real (<100%) cap. Probe: 75% cap with no substitutes → available 75, shortfall 25, `substituteUsed:false`. (**runtime-probed**)

## Broken / missing
- With a substitute listed, the default recovery is 50% of the shortfall, so a 75% cap plus `manure` yields 100% availability and zero shortfall. Probe: `available 100, shortfall 0, substituteUsed:true`. A rationing notice may never fire despite an active shock. (**runtime-probed**)
- `severity` does not enter either helper, so magnitude is decorative (stage 3). (**source-verified**)

## Fix
- Report pre-recovery availability and shortfall in the quote and notice; keep the recovered quantity as a separate `substituteAvailable` field.
- Fold severity into the recovery rate or document recovery as provisional.

## Evidence
- Caller chain: `engine/input-market.ts#placeInputOrder` → `#supplyShockRationingPct`, `#rationedSupplyQuantity`, `#supplierOrderFill`; read side `tools/registry/market-input-quote.ts#inputMarketQuote`.
- Design anchor: `lat.md/events-markets.md#Markets and risks#Supply shocks and competitors`.

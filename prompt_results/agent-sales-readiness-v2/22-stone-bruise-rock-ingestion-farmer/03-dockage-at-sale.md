# Stage 3 - Dockage at sale

Question: confirm the bruise dockage reduces the price actually paid for root crops.

## Evidence chain

- Harvest stores the docked lot: `src/farmbench/engine/crop-completion-harvest.ts:1295-1357` (`harvestToInventory`) with `harvestedQuantity * (1 - stoneDockage)` and `valueCentsPerUnit = round(base_price * settledValueFactor) - dockageCentsPerUnit`.
- Sale pricing chokepoint: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`market-sale-paths.ts:474-710`). When a lot-carried per-unit value exists, payable is `Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` (`market-sale-paths.ts:687-694`), then counterparty reputation and delivery-miss penalty (`market-sale-paths.ts:614-628`).
- Spot sale: `src/farmbench/engine/markets.ts#spotQuoteForLot` (`markets.ts:852`) is the single quote chain; `sellSpotLot` (`markets.ts:940`) refuses an unpriced crop with `UNPRICED_CROP` (`markets.ts:1028`) instead of accepting a caller price.
- Bruise can additionally cap grade at sale: `market-sale-paths.ts:509-520` maps bruise >= 25 to `sample` and bruise >= 10 from `US No. 1` to `US No. 2`. Harvest raises `bruisePct` by 6 when rock was ingested without an engaged trap (`crop-completion-harvest.ts:1132-1140`), so rock damage feeds both a repair bill and a possible grade cap.

## What works

The stone dock reaches cash: the lot's booked value is lower, and `settledLotPriceCents` pays the lower of booked value and the engine quote. A caller cannot pass a higher price to override it. The grade-cap path is a second, independent transmission from rock damage to price.

## What is broken or missing

- If the market quote is below the docked book value, the payable price is the quote and the stone dock is masked in the ticket. That is correct anti-mint behaviour, but the sale receipt does not separately show the stone dock, so an agent cannot attribute a low ticket to stone versus market.
- For non-stone-sensitive crops the quantity dock is zero but rock damage can still cap grade via `bruisePct` only for `potato`/`pumpkin` (`crop-completion-harvest.ts:1132-1140`); wheat rock damage is cash-only.

## Agent impact

The agent can trust that a stony root crop sells for less, but cannot read the stone share from the sale ticket to decide whether a pick pass paid off.

## Fix

Add the harvest's `stoneDockage` and `gradingFactor` components to the lot's settlement metadata and echo them in the sale response (e.g. `settlementBreakdown: { stoneQuantityDockPct, stoneQualityDockPct }`), without changing `settledLotPriceCents`'s min() rule.

# Stage 7 — Decision

Does reweighted advice change a real `plant_field` or `spray_field` work order?

## What works

- Paid analyst signals *do* reach settlement on a different seam: `src/farmbench/engine/market-advice.ts#adviceSaleDecision` (via `sell_spot`) shifts realized sale price within `ADVICE_SALE_PRICE_CAP_BPS` (`lat.md/marketing-channels.md#Advice-led spot decisions`). That is advice-driven, but it is price advice, not `standingRating`-weighted advice. **[source-verified]**

## What is broken / missing

- There is no path from `standingRating`/`advisorAdvice` to `plant_field` or `spray_field`. The advice lines are prose; no work-order handler reads `advisorAdvice`. **[source-verified]**
- `get_advice`'s payload carries `enablingTool: 'get_advice'` (`info-advice.ts:347`) but no recommendation id that a plant/spray tool consumes. **[source-verified]**
- No runtime decision probe was run. **[environment-verified]**

## Fix

Publish a bounded, engine-derived recommendation (e.g. `recommendedInputProductId`/`rate`) from the standing-weighted advice and consume it in `plant_field`/`spray_field` with validation, so a band change is observable in a work order.

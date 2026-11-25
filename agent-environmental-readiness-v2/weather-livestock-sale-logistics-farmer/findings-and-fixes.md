# Findings and fixes — weather-livestock-sale-logistics farmer

Severity: Critical > High > Medium-High > Medium > Low.

## F-01 — High: pickup risk in observation is backward-looking, not a forecast

`processorPickupRisk` is `(herd.pickupMisses ?? 0) >= 2 ? 'high' : 'low'` (`src/farmbench/tools/registry/foundation.ts:473`, typed at `observe.ts:231`), while `processorPickupOutcome` (`livestock-health.ts:279-345`) derives risk from forecast rain/heat. **Blocks:** the agent cannot see that a chosen pickup day is weather-exposed before confirming the sale. **Fix:** add a `pickupOutlook` computed from `processorPickupOutcome` on each scheduled day with `missProbability`, `forcedMiss`, `expectedDiscountPct` and `enablingTool: 'sell_product'`.

## F-02 — High: heat-forced miss threshold unreachable on seed 1

Forced miss requires `tMaxC >= 38` (`livestock-health.ts:306`); probe of `dailyWeather('1', d)` for d=1..365 gives max 32.8 °C (0 days ≥38), even with `heat` regime +2.5 °C (`weather.ts:815`) or `drought` +1.5 °C. **Blocks:** half the documented weather trigger never fires on the specified seed. **Fix:** lower to ≥35 °C or drive from a catalog `heat_dome`/`heat_wave` event flag.

## F-03 — Medium-High: no sale-logistics driver or counterfactual

`lifecycle-drivers.ts` and `lifecycle-drivers-environmental.ts:6-12` omit sale logistics; reference seed 1 is −470,673 cents and the scripted driver never schedules a pickup. **Fix:** add a `sale_logistics` careful/control driver, NAV delta and profit floor.

## F-04 — Medium: processor standing is cosmetically docked

Misses call `adjustReputation(..., COUNTERPARTY.processor, -min(6, misses*3))` (`livestock.ts:652-659`), but `reputationPriceMultiplier` is used only by `market-sale-paths.ts:2,130` and `observe-views.ts:318,696`, not by livestock sales (`registry-livestock-sales.ts`). **Fix:** apply a processor-standing multiplier/queue priority in the livestock sale paths.

## F-05 — Medium: miss notice has no enabling tool

`PROCESSOR_PICKUP_MISSED` (`livestock.ts:626`) is absent from `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:1407-1432`). **Fix:** map it to `sell_product`/`send_to_processing`.

## F-06 — Medium: no reschedule action after a missed pickup

The +3-day reschedule is automatic (`livestock.ts:620-634`); no tool lets the agent pick a new day in light of the forecast. **Fix:** add a `reschedule_processing_pickup` action that re-prices risk.

## F-07 — Low: two overlapping processor paths

`sell_product` and `send_to_processing` price the same sale differently with no quote comparison tool. **Fix:** publish `get_processor_quote` comparing price, welfare floor, slot and weather discount.

## Resolved since the prior audit

- Sale tool bypassed pickups → `sellLivestockProduct` now accepts `schedulePickup`/`pickupDay` and creates a scheduled receivable (`registry-livestock-sales.ts:244-256, 814-956`).
- Weather only nudged 3 %→5 % → severe weather forces a miss (`precipMm >= 28 || tMaxC >= 38`, `livestock-health.ts:305-307`) and the daily rain cap is 150 mm (`weather.ts:180`); seed-1 probe found 2 forced-rain days.
- `weightKg`/`transport` absent from schema → present via `COMMON_TOOL_ARG_KEYS` (`fallbackArgKeysFor('sell_product')`).
- Pickup date hard-coded to today+14 → `pickupDay` is agent-selectable (`registry-livestock-sales.ts:247-256, 814-815`).

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05 → F-06 → F-07.

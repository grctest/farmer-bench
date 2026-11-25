# Stage 4 — Discounts

**Design intent.** `lat.md/events-markets.md#Markets and prices` and `lat.md/marketing-channels.md` say delayed/damaged deliveries are discounted against the receivable.

**Exposed / reachable / functional.** On a miss, `penaltyPct = reason === 'WELFARE_REFUSAL' ? 15 : 10 + Math.round(weatherSeverity * 10)` (`livestock-health.ts:340-341`), so a weather miss costs 10–20 % of the scheduled amount. `livestock.ts:615-619` applies `amount * (1 - penaltyPct/100)` to the receivable and posts a notice; the reduced amount is what eventually settles to cash. Transport-welfare discounts are separate and live in `processorTransportSettlement` (`livestock-processing.ts:599+`), applying `welfarePremiumMultiplier` and `transport.payoutMultiplier` once.

**Broken / missing.** The weather discount is a flat 10 + severity band, not a calibrated heat-vs-rain price curve, and it is invisible until after settlement — no tool or observation field reports `expectedDiscountPct` for a pending pickup. The processor standing hit (`adjustReputation(..., -min(6, misses*3))`, `livestock.ts:654-659`) is observed (`observe.ts` reputation view) but **no livestock sale path consults processor reputation**: `reputationPriceMultiplier` is imported only by `market-sale-paths.ts:2,130` (elevator/crop) and `observe-views.ts:318,696`, not by `registry-livestock-sales.ts`. So the standing penalty is economically cosmetic for this lens.

**Fix.** Publish `expectedDiscountPct`/`weatherSeverity` on pending scheduled pickups; wire processor reputation into `sell_product`/`send_to_processing` price or slot priority; calibrate the discount against a published rain/heat delay band.

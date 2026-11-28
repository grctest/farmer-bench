# Stage 2 — Entry price — futures-curve farmer

**Status: FIXED — the named spot-entry seam is gone.**

## What works
- `buy_futures` (`tools/registry/markets.ts:843-877`) takes `deliveryDay`, resolves the expiry year index, and sets `entryPrice = futuresQuoteCents(market, marketCrop, validQuoteDay, state.clock.day, state.clock.yearIndex, quoteExpiryYearIndex)`. The response publishes `quoteSource:'engine-term-structure'` alongside `spotPriceCents`. (**source-verified**)
- `futuresQuoteCents` (`engine/markets.ts:578-620`) uses the delivery-day seasonal factor and `carry = (0.6/10000) × daysToExpiry`, floored at 1 cent. (**source-verified**)
- Probe: spot 500c; day-30 quote 501c, day-300 quote 503c. (**runtime-probed**)
- Design anchor: `lat.md/events-markets.md#Contracts and futures` (deferred quotes accrue carry and converge to spot). (**source-verified**)

## Broken / missing
- The curve gradient is small (a few cents over a season) because carry is 0.6 bps/day — live but too shallow for a large carry trade. (**runtime-probed**)

## Fix
- Keep the single authority; if the persona needs an economically meaningful carry, recalibrate `FUTURES_CARRY_BPS_PER_DAY` through the sanctioned calibration gate.

## Evidence
- `tools/registry/markets.ts#buy_futures` → `engine/markets.ts#futuresQuoteCents`, `#seasonalMarketFactor`, `#FUTURES_CARRY_BPS_PER_DAY`.

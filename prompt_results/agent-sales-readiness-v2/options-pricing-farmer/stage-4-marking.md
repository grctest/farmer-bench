# Stage 4 — Marking — options-pricing farmer

**Status: WORKS — nightly marks against the engine close.**

## What works
- `markOptionsToMarket` (`engine/market-system.ts:1540-1567`) maps open positions through `optionNightMark` with `marketPrice(market, position.underlyingCropId)`, persisting `markValueCents`, `markPriceCents`, `markYearIndex` and `markDay`. It is called on the nightly path (`market-system.ts:330`). (**source-verified**)
- `settleOptionPosition` (`engine/options.ts:389-440`) settles exercise/expiry from the same engine-derived underlying price, and `optionSettlementCashFlowCents` (`:469-487`) avoids paying premium twice. (**source-verified**)
- Design anchor: `lat.md/marketing-channels.md#Marketing channels#Advice-led spot decisions` is unrelated; the options authority is `lat.md/enterprise-economics.md#Options and negotiation`. (**source-verified**)

## Broken / missing
- Marks use the stored premium basis, which excludes the standing factor applied at open (stage 2). Fixing that mismatch also aligns marks. (**source-verified**)

## Fix
- Persist the paid premium (with standing) and recompute time value from the real contract window (stage 3).

## Evidence
- `engine/market-system.ts#markOptionsToMarket` with caller `#createMarketSystem`; `engine/options.ts#optionNightMark`, `#optionMarkValueCents`, `#settleOptionPosition`.

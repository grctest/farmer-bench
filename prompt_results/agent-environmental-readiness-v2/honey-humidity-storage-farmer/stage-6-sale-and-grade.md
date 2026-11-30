# Stage 6 — Sale and grade (honey-humidity-storage farmer)

**Purpose.** Do graded honey lots settle to cash via `buyerChannelGate`, and does storage quality change realized price?

## What works

`buyerChannelGate` (`apiary-quality.ts:867-897`) blocks `suspended` buyers outright (0.5 multiplier) and caps others at 500 lb default; `BUYER_BAND_PREMIUM_PCT`/`buyerStandingPriceMultiplier` (`:423-454`) are the single band table shared by gate and sale. `honeyGrade` multipliers A/B/C/processing = 1/0.9/0.72/0.4 (`:159-164`). `manageBeesStorage` revalues `honey_extracted` inventory lots by the new grade multiplier (`registry-livestock-bees-storage.ts:65-78`), and the sale path settles through the same gate/standing (state-derived `buyerStanding` in `manageBeesStanding`, `registry-livestock-bees-actions.ts:1543-1615`). Storage downgrade therefore cuts realized cash. `source-verified`; `lat.md/enterprise-economics.md#Apiary quality` and `lat.md/compliance-trade.md#Chain audit and verification`.

## What is broken / missing

No open finding specific to sale. The only perception gap is F35-03/F35-04 (stage 1): the food-safety observation and quality tool can under-report the grade that actually settled.

## How to fix

Apply the stage-1 read fixes; no settlement fix needed.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: `buyerChannelGate` + grade multipliers settle cash. Works. Governing symbols re-verified in `src/`: `colonyWaterHaulCostCents`, `DROUGHT_DEARTH_SEVERITY`, `driftExposureForPlacement`. Leading caveat: [Medium] the food-safety read still uses stale moisture/purity field names and storage broadcasts one climate to all colonies.

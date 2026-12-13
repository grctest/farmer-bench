# Stage 6 - Sale and grade: do graded lots settle to cash?

Verdict: **WORKS**, with the caveat that the grade being sold can be caller-influenced.

## Evidence

- Harvest mints a `honey_extracted` inventory lot with a persisted grade,
  value and optional hold tick (`registry-apiary-harvest.ts` 373-403).
- Sale goes through the generic market path: `spotQuoteForLot`
  (`markets.ts` 852-874) reads the lot's persisted grade through
  `effectiveGradeForLot` (`drying.ts` 1383-1400) and prices it with the
  canonical grade multiplier (`market-sale-paths.ts` 725-744), then
  `sellSpotLot` settles and refuses an unpriced lot.
- Honey outlets are gated by `honeyTradeBlocked`/`apiarySaleBlocked`
  (`apiary.ts` 28-37; `food-safety.ts` 1008-1024), and the suspended buyer
  band blocks the channel in `buyerChannelGate` (`apiary-quality.ts` 963-993).
- Buyer standing is persisted and derived from delivered/missed contracts
  and residue history (`apiary-quality.ts` 497-549;
  `registry-apiary-harvest.ts` 311-342).

## What is broken for an agent

1. The grade that settles is the lot grade, and `manageBeesStorage` can raise
   that lot grade from caller-supplied climate
   (`registry-livestock-bees-storage.ts` 66-77). A higher grade then prices
   higher at `spotQuoteForLot`. See F35-01.
2. The honey product catalog note says "no grade degradation is modeled"
   (`catalog/data/products/livestock.json` honey row) while
   `apiaryStorageQuality`/`advanceHoneyStorage` do model degradation. The note
   is stale and misleads catalog readers. See F35-05.
3. Honey has no dedicated direct channel in `markets.json`; it sells through
   the generic product path with the buyer-channel cap and standing premium
   applied by the apiary helpers, so `buyerChannelGate` is advisory at the
   sale unless the caller uses `manage_bees sell`.

## Fix

- Regrade from persisted state only at sale time or at storage time, not from
  caller climate (F35-01).
- Update the product note (F35-05).

# Stage 8 - Settlement and evidence: where egg-quality value lands

## What the loop needs

The egg check should land in cash, NAV and standing, with evidence tying it to shell quality and housing.

## Source trace

- **Cash:** `sellLivestockProduct` posts the settled revenue to cash / livestock sales (`registry-livestock-sales.ts` sale block around 1500-1580); `sell_direct` adds the catalog channel premium as a separate balanced entry (`market-channels.ts:1029-1059`).
- **NAV:** sold egg lots are drawn down pro-rata (`registry-livestock-sales.ts:1313-1341`) and cash rises; `src/farmbench/engine/scoring.ts#computeNav` reads both.
- **Standing:** `recordBuyerSale` after the sale; residue/contamination failures move `livestock_buyer` standing (mycotoxin audit Stage 6).
- **Evidence:** lot grade persisted at collection (`registry-livestock.ts:1998-2013`), egg sale result echoes `eggShellQualityMultiplier` (`registry-livestock-sales.ts:1590`), batch `shellQualityPct` persisted and observed, `HOUSING_GUIDE_MATRIX` published through `getHousingGuide`.

## What works

Cash and NAV effects are real, and the shell multiplier is echoed on the receipt.

## What is broken or missing

The housing premium applied to the sale is not echoed (only the shell multiplier), so an agent cannot reconcile which herd's housing priced the eggs - especially relevant to F-19-02.

## Fix

Echo `eggHousingPremiumMultiplier` and the origin herd id in the sale result, and persist them on the sale record.

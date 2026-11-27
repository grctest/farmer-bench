# Stage 5 — Malting band

Check: Find live callers of `maltingBarleyQuality`; does a malting-qualifying band pay more at settlement?

## What works

Live chain: `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:1560-...`; protein band 9-12.5%, moisture <=13.5%, germination >=95%, cumulative quality >=0.75) <- `crop-completion.ts:1816-1823` -> `maltingFactor` folded into `settledValueFactor` (`:2160-2171`) and `maltingGrade` stamped on the lot (`:2233`) -> `settledLotPriceCents` (`market-sale-paths.ts:205-290`) -> `spotQuoteForLot` (`markets.ts:763`) -> `sell_spot` -> cash. `MALTING_PREMIUM_CENTS_PER_BU` = 150 (`market-sale-paths.ts:293`). [[lat.md/compliance-trade#Specialty contracts and identity preservation]]

## What is broken or missing for an AI agent

The premium is realised only when `field.proteinInputs` was recorded before harvest; late nitrogen without that seam cannot earn it. No seed-1 low-vs-high-protein cash delta was measured.

## How to fix

Add a sale receipt field `maltingFactorApplied` and a seed-1 counterfactual asserting the price gap.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.

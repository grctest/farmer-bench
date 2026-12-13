# Stage 6 - Harvest settlement

Do the heat and shatter factors flow into real harvested bushels and revenue?

**Status: works.**

## Source trace

- Heat enters the stand's daily quality through `thermalQuality` in
  `src/farmbench/engine/agronomy.ts`, is accumulated by
  `src/farmbench/engine/phenology.ts#dailyQualityProduct`, and becomes
  `cumulativeQuality`.
- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` computes
  biological yield from `yieldPotentialPerAcre x cumulativeQuality`, then applies
  harvest loss and the calibrated shatter factor through
  `src/farmbench/engine/yield.ts#harvestedYield`.
- The harvested lot is created and priced on the sale path
  (`src/farmbench/engine/markets.ts#spotQuoteForLot`), and the harvest summary records
  revenue/cost/net (`src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary`).
- Grade is settled by `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`
  (a post-remediation symbol).

## What works

- Both factors are multipliers on realized yield, not notices; the same helpers are
  used by the outlook and the settlement.
- A heat-killed stand settles at a 0.02 quality cap, so the loss is visible in the lot.

## Gaps

- H-1 makes the heat loss mostly binary (dead stand) rather than the graded loss the
  table promises, so the settled bushels do not reflect the documented 5-10%/day curve.
- No runtime measurement of the bushel delta was made in this pass.

## Verdict

The settlement path is real and single-sourced.

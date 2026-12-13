# Stage 6 - Harvest settlement

Does the water-stress yield factor flow into actual harvested bushels and revenue at
settlement?

**Status: works.**

## Source trace

- The water channel is folded into the stand's daily quality by
  `src/farmbench/engine/phenology.ts#dailyQualityProduct` from the
  `waterQuality` input passed by agronomy (`etWaterQualityFactor`).
- Cumulative quality persists on the stand and harvest settlement uses
  `yieldPotentialPerAcre x cumulativeQuality` (`lat.md/crops.md#Yield and harvest`).
- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` grades,
  dries and creates the inventory lot; `src/farmbench/engine/markets.ts#spotQuoteForLot`
  and `#sellSpotLot` price the sale.
- The harvest summary row records revenue, cost and net
  (`src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary`).

## What works

- The stress factor is not a notice: it multiplies the same accumulated quality that
  yield potential is multiplied by, so a drought-stressed stand harvests fewer bushels
  and earns less.
- The effect compounds over days because daily quality is a geometric product; a
  multi-day dry spell at a sensitive stage is worse than a single bad day.

## Gaps

- D-1 biases the factor by stage (over-penalty at flowering, no penalty at emergence),
  so the settled bushels carry that bias.
- No runtime measurement of the bushel delta was made in this pass (rerun rules).

## Verdict

The settlement link is real and single-sourced.

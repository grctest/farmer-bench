# Stage 5 - Profit

Does a fixed-seed cold night show a real yield and cash loss versus a warm
counterfactual?

**Verdict: REAL LOSS REACHABLE, COUNTERFACTUAL ABSENT.** The loss is source-grounded; it
was not measured because runtime was not re-probed.

## Mechanism

For the same seed and day, a `tMinC` at or below 0 C gives `transplantWeatherFactor = 0.9`
instead of 1.0 (`src/farmbench/engine/transplants.ts`, lines 342-351). That factor:

1. scales `planterPopulationFactor` by 0.9 in `applyPlantCompletion`
   (`src/farmbench/engine/crop-completion.ts`, lines 920-932), which lowers
   `yieldPotential` linearly (`src/farmbench/engine/yield.ts`, lines 17-25);
2. scales the establishment bonus from 0.02 to 0.018 before the
   `MAX_ESTABLISHMENT_BONUS` cap (`src/farmbench/engine/yield.ts`, lines 499-515).

A smaller harvested lot settles at the market quote (`src/farmbench/engine/markets.ts`,
`spotQuoteForLot`) and a standing crop is valued by `computeNav`
(`src/farmbench/engine/scoring.ts`, line 1063). Both the cash and NAV legs therefore carry
the loss. The exact cents delta depends on crop, acres, seed quality and the market day and
is **not re-probed**.

## Why there is no counterfactual

The runner has no transplant lens and no weather-toggle arm; the chill factor is a pure
function of seed/day/year and cannot be fixed to a cold or warm value from a scenario
option. The only way to compare arms today is to run two seeds and hope the hand-off nights
differ, which is not a controlled comparison. This is TCE-07.

## Batch value

A raised batch is expensed at raising time (seed debit, cash credit in `raiseTransplants`,
`src/farmbench/engine/transplants.ts`, lines 313-321) and is not carried as an asset in
`computeNav`. Expiry is therefore an invisible loss, and the readout shows no cost or value
per batch.

## Caveat on the loss size

Because the zoned path applies the positive bonus at 1/100 scale (TCE-03), the *bonus* leg
of the cold-night loss is negligible on default zoned fields; the population leg (0.9x) is
the dominant chill effect there.

## References

- `lat.md/scoring.md` (NAV and growing-crop haircuts).
- `lat.md/crops.md#Yield and harvest`.

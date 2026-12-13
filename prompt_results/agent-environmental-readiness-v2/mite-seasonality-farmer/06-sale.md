# Stage 6 - Sale: does a condemned lot block sale, and does clean honey settle?

Verdict: **WORKS**.

## Evidence

- `apiarySaleBlocked` blocks `honey_extracted` sales while a residue violation
  or withdrawal hold exists (`food-safety.ts` 1008-1024), and every honey
  outlet calls it (`apiary.ts` 28-37; `registry-apiary-harvest.ts` 36-59;
  `markets.ts` 987; `market-channels.ts` 962-972).
- Harvest itself refuses colonies in withdrawal
  (`registry-apiary-harvest.ts` 101-123).
- Clean honey harvests into a graded inventory lot and sells through the
  generic market quote (`registry-apiary-harvest.ts` 373-403;
  `markets.ts` 852-874).
- Buyer standing from residue history affects the price multiplier
  (`apiary-quality.ts` 497-549, 963-993).

## What is broken for an agent

The hold is apiary-wide: one treated colony blocks sale of every honey lot,
including lots harvested before the treatment (`food-safety.ts` 1008-1024).
That is conservative but can idle clean inventory for 56 days. The lots do
carry `lotHoldUntilTick` (`registry-apiary-harvest.ts` 290-296, 386-388), so a
lot-scoped gate is feasible.

## Fix

- Scope the hold to lots stamped with the active hold, or clarify the
  apiary-wide quarantine in the tool response.

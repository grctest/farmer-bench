# Stage 3 - Wet-spring denitrification and leaching

## What works (source-verified)

- `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa` loses nitrate at a
  0.04/day base rate times `exp(0.08*(T-15))` and a squared anaerobic factor
  between onset WFPS 0.6 and full 1.0 (`DENITRIFICATION_ONSET_WFPS`,
  `DENITRIFICATION_FULL_WFPS`), capped at the nitrate pool.
- `src/farmbench/engine/soil.ts#nitrateLeachingKgHa` removes
  `leachable * min(0.15, drainageMm / basis)`, with the leachable pool net of
  the denitrification just taken, so the two losses cannot double-count.
- `updateSoilWithFlux` applies both through `applyNutrientFlux` and asserts the
  mass balance afterwards; pre-drain WFPS is used for denitrification, so
  ponded water drives it even when drainage is about to remove it.
- `denitrification` and `leaching` appear in the season ledger readout.

## Gaps for an agent

- Same 4x rate issue as stage 2: daily loss formulas run on every quarter-day
  tick. Denitrification at 4%/day of nitrate above the gate becomes ~16%/day
  effective, which can drain a wet field's nitrate in a week rather than a
  month (High).
- The leaching basis is shrunk with the tick (`50 * max(0.25, hoursScale)` =
  12.5 at six hours), which offsets the smaller per-tick drainage and leaves
  the daily leaching fraction roughly 4x too high as well (High, same root).
- The anaerobic gate is a hard WFPS threshold; there is no agent-visible
  warning before it crosses (Medium).

## Verdict

**Exposed, reachable and functional** - losses are real and reconciled - but
**over-fast** because rates are not scaled by elapsed time.

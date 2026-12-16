# Stage 2 - Regime application

## What works (source-verified)

- `applyClimateRegime` shifts daily weather per regime (drought: +2 C tMax, 0.35x precip, 1.25x et0, more solar; heat: +4 C tMax, 0.8x precip, 1.3x et0) and re-derives humidity from the shifted temperatures, so a dry/hot regime really changes both rain and humidity.
- The regime also scales wet-day probability (`WET_REGIME_PROBABILITY_MULTIPLIER`) and is persisted/advanced by the climate system.
- `weatherForStateRead` is the single regime-aware read path.

## Gaps for an agent

- The `variable` regime applies no shift (the switch has no case), and the regime overlay is not clamped against the monthly-normal scaling (see the multi-year regime audit M3/L2) (Medium).
- The agent cannot *select* a regime (correctly - it is exogenous).

## Verdict

**Functional**: the dry/hot regime changes daily weather and nectar-relevant humidity.

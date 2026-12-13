# Stage 7 - Profit

Does a fixed-seed 365-day year make the calibrated rainfall regime
consequential, or is the forecast cosmetic?

## Evidence

- `committed-artifact`: the published scripted-year reference is unprofitable
  on seeds 1-3 (`README.md`; `docs/reference/scripted-year-baseline.json`), so
  there is no committed profitable baseline to attribute to rainfall skill.
- `source-verified`: the regime moves real quantities - wet-day probability,
  precipitation amount, temperature offset, solar/wind multipliers
  (`src/farmbench/engine/weather.ts:1988-2031`, `2074-2086`) - and those reach
  soil water, trafficability and ET deficits. It is not cosmetic.
- `source-verified`: the scored environmental lens does not price the regime
  (`src/farmbench/engine/scoring.ts:603-729`), and the anchor gap is biased
  (stage 3), so the agent cannot reliably tell whether its decisions beat the
  regime.
- `not re-probed`: no seed was run, so no measured profit delta exists between
  a regime-aware and a regime-blind policy.

## Verdict

Inconclusive. The regime is physically consequential but not cleanly measurable
by the agent or rewarded by the score. Fixing the anchor/normal mismatch and
the wet-day frequency (findings H-1, H-2/M-1) is a precondition for any
profitability claim about rainfall-regime play.

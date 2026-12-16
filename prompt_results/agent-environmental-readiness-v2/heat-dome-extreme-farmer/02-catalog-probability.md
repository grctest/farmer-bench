# Stage 2 - Catalog and probability

## What works (source-verified)

- `CALIBRATED_EXTREMES` includes `heat_dome` with a 6-year return interval,
  severity bands `cornPollinationLossPerDay: [0.05, 0.1]` and
  `livestockHeatMortality: [0.015, 0.015]`, source basis and an `aspirational`
  flag.
- `extremeAnnualProbability(id)` is `1 / midpoint(returnIntervalYears)` - for
  the dome exactly 1/6 - and `extremeEnabled` gates it by the enabled pack
  (`DEFAULT_ENABLED_EXTREME_PACK` enables all).
- `heatDomeArmedForYear(seed, yearIndex, pack)` draws `uniform(seed,'events',yearIndex,'heat-dome-arm',0)`
  against that probability, so the stated annual probability really governs
  arming.
- `EVENT_MAGNITUDES.heat_dome` is `{low: 0.7, high: 1.3}` in
  `src/farmbench/engine/events-breadth.ts`, and the catalog event carries
  `annual_probability: 0.1667`.

## Gaps for an agent

- Two probability sources exist for the same hazard: the catalog event's
  `annual_probability` and `extremeAnnualProbability`. They agree today
  (1/6) by coincidence of calibration; an edit to one would silently
  desynchronize. Fix: derive the catalog value from the calibrated band.
- The severity bands are declared but only their midpoint for pollination loss
  is stored (see stage 4) (Medium).

## Verdict

**Functional**: the dome is catalogued, and the seeded draw uses the stated
probability.

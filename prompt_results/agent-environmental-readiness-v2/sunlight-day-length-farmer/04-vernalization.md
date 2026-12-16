# Stage 4 - Vernalization

## What works (source-verified)

- `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`
  is 600 hours, and `#vernalizationProgress(chill, required)` is the clamped
  fraction with `#vernalizationSatisfied` as its predicate.
- The agronomy tick accrues cumulative chill (`chillingHoursSincePlanting`,
  using the chilling soil-temperature band and a warm-night share) and passes
  the persisted `stand.vernalizationHours` as the authority once present
  (`quarterlyCropGdd` lines 1199-1212).
- `effectiveGddForDay` gates thermal advance on the vernalization fraction for
  the long-day class, and `#stageForStandGdd` gates maturity on it, so stem
  extension is really delayed until the requirement is met.
- Field status publishes cumulative chill and satisfaction so a warm autumn is
  diagnosable (lat.md/crops.md#Crop development).

## Gaps for an agent

- **The gate may be unreachable in one crop year.** The prompt's Critical caveat
  and `lat.md/crops.md` record that winter wheat cannot mature in-year on seed
  1: the 365-day horizon with the March-February calendar and the chilling
  requirement leave the crop short. A requirement the season cannot satisfy is
  a dead end for the only light-sensitive crop.
- The required hours are duplicated as `WINTER_WHEAT_CHILLING_HOURS` in
  agronomy and `VERNALIZATION_REQUIRED_CHILLING_HOURS` in phenology; two
  constants for one gate can drift (Low).

## Fix direction

Calibrate the winter-crop requirement and planting window so a fall-planted
wheat can vernalize and mature within 365 days on a typical seed (or publish an
explicit "not maturable in-year" flag and price it as a cover/forage only), and
derive one constant from the other.

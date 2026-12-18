# Stage 4 - Nectar collection

## What works (source-verified)

- `bees.ts#updateColony` computes honey gain as
  `nectarFlow * (population/10000) * (healthPct/100) * forageWeather`, so
  weather multiplies the gain rather than adding a constant.
- `createApiarySystem` derives `nectarFlow` from the catalog daily flow, the
  placement factor, the bloom multiplier, the siting hazard and the water
  stress factor, and passes `forageIndex` as `forageWeather` (1281-1325).
- Colony health, population, queen state, mite growth/treatment, winter ration
  and honey storage advance in the same tick; the winter settlement
  (`bees-winter-storage.ts#settleApiaryWinterAndStorage`) prices starvation,
  smoke taint and storage quality.
- Honey lots are produced by `harvestApiaryHoney` (evening-only, excludes
  contracted colonies), graded, and sold through the buyer-channel gate.

## Gaps for an agent

- **Medium - BEE-06:** siting hazard is applied twice to honey gain
  (`(1 - sitingHazard)` in both `nectarFlow` and `forageWeather`), and the bloom
  factor is applied twice (bloom multiplier and `forageIndex` bloom factor), so
  a dearth field receives ~0.09 of bloom nectar, not the documented 0.3 floor.
- **Medium - BEE-07:** moisture/purity defaults are written back as persisted
  values after the first tick, freezing the weather link; `storageDays` runs
  from day 1 whether or not honey exists; storage temperature defaults are 20 C
  in readouts and 15 C in settlement.
- **Medium - BEE-08:** one clean-store action removes 50 taint points (tool +
  tick), not the published 25.
- **Low - L1 residual (BEE-02):** the day's nectar flow / projected gain is not
  published before harvest (stock `honeyKg` is).
- **Low - BEE-23:** `forageWeatherFactor` still defaults a missing temperature
  to 25 C.

## Verdict

**Functional settlement**: optimal days raise honey and bad days cut it, but
the multiplier stack and storage state need correction.

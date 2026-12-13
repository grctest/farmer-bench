# Stage 2 - Weather-driven mineralization

Do warm, wet days release N into the plant-available pool?

## What works

- `dailyNitrogenMineralizationKgHa` scales by a temperature factor capped at
  2.5 (`2 ** ((T - 20) / 10)`), a water factor from wilting point to saturation,
  and a default 0.005/day rate on the active organic pool
  (`src/farmbench/engine/soil.ts:839-888`). `source-verified`.
- Mineralization is applied inside `updateSoilWithFlux`: active organic N is
  drawn down, ammonium and total N rise, and the process ledger records it
  (`soil.ts:590-597`, `639-651`). `source-verified`.
- The mass-balance assertion runs in the same function
  (`soil.ts:652`, `1114-1132`). `source-verified`.

## Gaps

- **The daily rate is applied four times per day.** `updateSoilWithFlux` is
  called from `settleFieldWeatherAndSoil` on every phase with `hours: 6`
  (`src/farmbench/engine/agronomy-field-weather.ts:321-328`), and the agronomy
  field pass runs each tick. `dailyNitrogenMineralizationKgHa` has no `hours`
  input and is not scaled by `hoursScale` (which only scales gravity drainage,
  `soil.ts:528`, `546`). A full day therefore mineralizes roughly 4x the
  published daily rate. `source-verified`; realized pool trajectory
  `not re-probed`.
- The same is true of `dailyDenitrificationLossKgHa` and of the leaching
  fraction basis (stage 3). `source-verified`.
- A second mineralization credit exists in the crop-uptake path per
  `lat.md/nutrient-herd-detail.md#Uptake shapes` (organic-matter credit at
  0.125 kg/ha/day per point above 3%), so the N book has two mineralization
  sources whose interaction is not reconciled in one place. `historical`
  (doc claim) and `source-verified` only for the soil-side function.

## Agent consequence

Warm wet days do release N, but at four times the stated daily rate. The
agent's budget plan built from the daily numbers will be wrong, and the active
organic pool can be drawn down far sooner than the published rate implies.

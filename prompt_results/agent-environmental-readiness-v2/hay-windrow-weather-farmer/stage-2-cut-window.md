# Stage 2 — Cut window

Question: does the cut start derive moisture from seeded weather rather than a caller-declared quality label?

## Design intent

`lat.md/weather.md#Daily weather` and `#Forecasts` define the seeded rain/humidity/heat that drive moisture.

## What works (source-verified)

- `forage.ts#cutForage` (~`:319-360`) calls `dailyWeather(seed, clock.day)` (`weather.ts:322`) and derives windrow moisture from seeded RH (`68 + (RH−70)×0.25` at `:354-356`). A caller-declared quality/moisture label cannot enter: the tool validates `cropId` and the engine owns the bands (`FORAGE_CROPS:51-74`).

## What is broken / missing for an AI agent

- **Low finding:** the `cover_mix` band and the RH sensitivity are provisional `estimate`/`low` figures (`:354-356`, comment at `:43-49`), not catalog-derived, so the moisture the agent is told to expect is approximate.
- **Medium finding:** stands like `clover`/`vetch`/`cereal_rye` are engine-cuttable (`FORAGE_COMPATIBLE_STANDS:91-96`) but cannot be scheduled because the tool gates on `isForageCropId` (`:56`).

## How to fix

Source bands/sensitivity from `catalog/data/grain-handling.json`; widen tool validation to the compatible-stand set (or add crops to `FORAGE_CROPS`).

# Stage 2 - Water balance

Does each day update soil water with infiltration, evapotranspiration and drainage rather
than holding moisture constant?

**Status: works.**

## Source trace

- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` calls
  `src/farmbench/engine/soil.ts#updateSoilWithFlux` every quarter-day tick with
  `precipMm = localWeather.precipMm / 4` (zero under drought),
  `et0Mm = localWeather.et0Mm * (drought ? 1.5 : 1) / 4`, `hours: 6`, a drainage
  retention factor and tile drainage depth.
- `updateSoilWithFlux` computes infiltration (texture-limited when `hours` is set),
  runoff, gravity drainage, tile drainage floored at 60% of plant-available water,
  and supply-limited ET:
  `et = max(0, min(waterAfterDrain - wiltingPoint, et0))`, then clamps water to
  wilting point..field capacity.
- Tile drainage is the sole writer of soil water from tiles
  (`lat.md/weather.md#Field weather`); controlled drainage modulates retention.
- `waterStress(soil)` reads the available-water fraction for the legacy channel.

## What works

- Water genuinely moves: rain infiltrates up to capacity, excess drains or runs off,
  ET removes water only down to wilting point, and the day's temperature updates the
  soil temperature.
- Under drought the engine both suppresses rain and raises reference ET 1.5x, so a dry
  spell is a real depletion, not a cosmetic flag.
- `updateSoilWithFlux` also computes denitrification and leaching from the same flux,
  so water and nutrient losses share one daily driver.

## Gaps

- The ET the soil removes uses reference `et0`, while the yield model's potential ET
  uses `et0 * cropKc` (D-1). The water balance is physically plausible; the deficit
  derived from it is biased by stage.
- The default driver is a no-op (D-5), so a naive run never exercises this balance.

## Verdict

Exposed, reachable and functional. The stage-bias in the deficit is priced in stage 3.

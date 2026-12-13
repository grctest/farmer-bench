# Stage 3 - Heavy-rain crusting

Does a post-planting heavy-rain day actually apply emergence loss and reduce
the emerged stand, or does it only print a notice?

## What works

- The calibrated curve is live: `CRUSTING_EMERGENCE` is 25 mm over a 48-hour
  window, 20-35% loss on `loam`/`clay_loam`, linear to 35% at 75 mm
  (`src/farmbench/engine/timing-curves.ts:467-508`).
  `crustingEmergenceLossFraction` takes the field's real
  `field.soil.texture`, not a hard-coded loam, in the live tick
  (`src/farmbench/engine/crop-zones.ts:1884`). `source-verified`.
- The 48-hour rain total is derived from persisted field rain:
  `field.rainMmLast24h + dayRainMm`, written at Night by
  `nextFieldRainAccumulator` (`src/farmbench/engine/weather.ts:107-125`;
  `src/farmbench/engine/agronomy.ts:1536-1538`). `source-verified`.
- Loss is applied to a real quantity in the tick: `crustEmergenceFactor`
  multiplies `physicalQuality` (`src/farmbench/engine/agronomy.ts:1801-1804`),
  which enters the daily quality product
  (`src/farmbench/engine/phenology.ts:739-778`). Emerged plants are reduced
  in telemetry and persisted (`src/farmbench/engine/crop-zones.ts:1890-1901`;
  `src/farmbench/engine/agronomy.ts:1914-1926`). `source-verified`.
- Loss only fires once per rain event: `newCrustEvent` requires the 48-hour
  total to rise by more than 0.5 mm over the persisted value
  (`src/farmbench/engine/crop-zones.ts:1881-1885`). `source-verified`.
- Rain of crusting intensity is plausible from the calibrated generator:
  Gamma summer shape 0.65 / scale 18.2 mm scaled to the monthly normal
  (`lat.md/weather.md#Daily weather`;
  `src/farmbench/engine/calibrated-weather.ts#PRECIPITATION_GAMMA`).
  `historical`; the realized frequency for a fixed seed is `not re-probed`.

## Gaps

- **The stand does not actually get thinner in the settlement model.** The
  loss writes `crustLossPct` and `emergedPlantsPerAcre` telemetry, but never
  updates `cropStand.populationFactor`. Harvest yield reads
  `populationFactor` (`src/farmbench/engine/yield.ts:12-23`), which was fixed
  at planting (`src/farmbench/engine/crop-completion.ts:1100-1135`). So a
  crusted stand keeps its planted population for yield. `source-verified`.
- **The one applied channel is diluted.** `seasonQualityIndex` averages each
  category across days before taking the product
  (`src/farmbench/engine/phenology.ts:943-974`), so a single crust tick with
  physical quality ~0.65 among a season of records moves the settled index by
  well under a percent at a typical physical sensitivity. `source-verified`
  from the formula; the exact magnitude for a seed `not re-probed`.
- The 48-hour total has two authorities: `field.rainMmLast48h` (persisted,
  `src/farmbench/engine/weather.ts:118-121`) and the tick's
  `rainMmLast24h + today` reconstruction (`crop-zones.ts:1872-1877`). They are
  adjacent windows rather than one shared value, so a probe or alert reading
  the persisted field can disagree with the loss computation.
  `source-verified`.

## Agent consequence

Crusting is real as a readout, but the only settled consequence is one day of
quality. An agent that ignores a crusting event loses little yield; the
incentive to replant comes mostly from the trigger flag, not from measured
loss. This is the opposite of the intended "stand loss is consequential" loop.

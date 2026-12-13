# Stage 3 - Rain-driven erosion and nutrient runoff

Does rainfall actually remove soil and P/K with real state mutation?

## What works

- `erosionLossKgHaPerYear` is a real function of slope, rain, cover and
  residue with a 2,000 kg/ha base (`src/farmbench/engine/soil.ts:1232-1246`),
  multiplied by the tillage erosion multiplier
  (`src/farmbench/engine/agronomy.ts:1480-1487`). `source-verified`.
- P/K runoff is dissolved/attached excess above the 12 kg/ha P and 90 kg/ha K
  agronomic bands, driven by transport depth, slope and cover
  (`soil.ts:1354-1456`), applied to the soil pools through `applyNutrientFlux`
  (`src/farmbench/engine/agronomy-field-weather.ts:357-375`).
  `source-verified`.
- Topsoil, N, P, K and organic matter are debited nightly through
  `applyErosionSoilDebit`, pool-capped and bounded at 20% (`soil.ts:1466-1529`;
  caller `agronomy.ts:1499-1512`). `source-verified`.
- Tile waterway sediment routes through `waterwaySedimentLossKgHa` and the
  field's waterway fraction/condition (`src/farmbench/engine/tile-drainage.ts:618-658`),
  consumed at `agronomy.ts:1488-1498`. `source-verified`.

## Gaps

- **The erosion rain driver is a daily proxy, not the rainfall regime.**
  `annualRainMm: 900 + localWeather.precipMm * 10`
  (`agronomy.ts:1483`): a dry day still uses 900 mm "annual" rain, and one
  day's rain is multiplied by ten. Erosion therefore barely responds to the
  calibrated wet/dry regime and never to season-to-date rain.
  `source-verified`.
- **Basis mixing.** `erosionRateKgHa` is an annual rate, but
  `waterwaySedimentKgHa` is computed per tick from quarter-day runoff and
  added to it (`agronomy.ts:1480-1498`); the sum is stored as
  `field.erosionLossKgHa`, used for the yield-memory penalty, divided by 365
  for the nightly debit (`agronomy.ts:1499-1502`) and read by the complaint
  signal. Four ticks per day each add a per-tick sediment term to an annual
  rate. `source-verified`.
- Runoff transport is capped at `min(1, depth/25)` per tick with a
  quarter-day depth, so a 25 mm day never reaches full transport in one tick;
  the loss is spread over four smaller transport factors and is lower than an
  equivalent daily calculation. `source-verified` from the formula.

## Agent consequence

Loss is real and mutates soil, but the magnitude is driven by a proxy rain
number and mixes annual and per-tick bases. An agent cannot attribute a loss
to a rain event or to its cover choice reliably.

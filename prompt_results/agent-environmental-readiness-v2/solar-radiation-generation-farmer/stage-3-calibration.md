# Stage 3 — Calibration

Question: is solar output anchored to a real climate rather than arbitrary constants?

## Design intent

`lat.md/weather.md#Climate regimes` and `#Seed and rate authority` describe an Ames-anchored generator with regime multipliers.

## What works (source-verified)

- `calibrated-weather.ts#AMES_ANCHOR` (`:18`) supplies the solar anchor; `weather.ts#clearSkySolarMj` normalizes raw solar by `AMES_ANCHOR.solarMjPerM2PerDay / CLEAR_SKY_SOLAR_MEAN_MJ` (`:310-316`).
- `diversified-enterprises.ts#fallbackClearSkySolarMj` (`:719-725`) is anchor-normalized the same way.
- `REGIME_SOLAR_WIND` (`weather.ts:1625-1638`) applies published regime multipliers; `weatherForRunDay` uses the published run seed (`run-config.ts#publishWeatherSeed`, `facade.ts#createRun`).

## What is broken / missing for an AI agent

- Only a neutral Ames anchor gap is published (`observe-views.ts:1510: solarAnchorGapMj`); the regime multiplier that actually scales the season is not disclosed, so an agent cannot reconcile forecast vs realized solar under a drought/wet regime.
- `CLEAR_SKY_SOLAR_MEAN_MJ` is duplicated as a private constant in `weather.ts:301` and `diversified-enterprises.ts:711`.

## How to fix

Publish `regimeSolarMultiplier` and a regime-aware anchor gap; consolidate the shared clear-sky mean in `calibrated-weather.ts`.

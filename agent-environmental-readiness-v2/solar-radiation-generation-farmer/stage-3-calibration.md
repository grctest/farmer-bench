# Stage 3 — Calibration

Question: is solar output anchored to a real climate rather than arbitrary constants?

## Design intent

`lat.md/weather.md#Daily weather` states the calibrated Ames anchor now drives the live generator; `lat.md/environmental-systems.md#Environmental readiness integration` says calibrated environmental effects are live in the standard ruleset.

## What works (exposed + reachable + functional)

- `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR` (`:17-27`) publishes `solarMjPerM2PerDay: 15.3`.
- `src/farmbench/engine/weather.ts#clearSkySolarMj` (`:310-316`) divides the raw `8 + 12·sin` envelope by `CLEAR_SKY_SOLAR_MEAN_MJ` and multiplies by `AMES_ANCHOR.solarMjPerM2PerDay`; `dailyWeather:359-364` then applies cloud attenuation. The anchor is therefore a **live caller**, not a dead band-test target.
- `calibrated-weather.ts#solarGapMj` (`:42-47`) and the observation field `weather.solarAnchorGapMj` (`observe.ts:917`, built from the live weather seed) let an agent see the deviation from the anchor.

## What is broken / missing for an AI agent

- `src/farmbench/engine/diversified-enterprises.ts#energySeasonSolarMjTotal` (`:666-679`) falls back to the **unanchored** `Math.max(2, 8 + 12 * Math.sin((day/365)*Math.PI))` at `:676` when no daily solar source is supplied. In the live tool path a source *is* supplied (`diversification.ts:139-142`), so the fallback is only a latent inconsistency — but any future caller that omits the source silently reverts to a pre-calibration curve.
- `AMES_ANCHOR` is a single annual mean; there is no monthly/seasonal calibrated solar band, so within-year shape remains a synthetic sine.

## How to fix

- Replace the `:676` fallback with the same Ames-scaled envelope used by `weather.ts#clearSkySolarMj` (import a shared helper rather than duplicating the constant).
- Publish the calibrated monthly solar band in `calibrated-weather.ts` and consume it in the settlement source.

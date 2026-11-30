# Stage 1 — Orientation (water, rain, ET, outlook)

## What the agent needs

`get_field_status` and `get_climate` must show soil water, recent rainfall, ET demand and a forecast dry spell before the deficit is locked in.

## What works

- `FieldObservation` publishes `soilWaterMm`, `waterFilledPoreSpace`, `rainMmLast24h/48h`, `seasonPrecipMm`, `etDeficitFactor` and `waterStressKyStage` (`observe.ts:713-824`, `observe-views.ts`). [source-verified]
- `dailyWeather` carries `et0Mm`, `precipMm`, `solarMj`; forecasts carry `et0Mm` intervals (`weather.ts:61,150,599`). [source-verified]
- `droughtActiveForState` (`events.ts:304-309`) now detects drought from a declared event OR the climate regime and is used in observation (`observe-views.ts:1991,2017`). [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Yield and harvest`, `lat.md/weather.md#Weather and climate#Daily weather`, `lat.md/land-water.md#Land, leases, and water#Drainage`. [source-verified]

## What is broken or missing

- **W-07 (Medium):** no ETa/ETm flux, demand or multi-day dry-spell outlook in `FieldObservation`; `get_climate` is registered (`advanced-systems.ts:1950`) but absent from `input-schema-fallbacks.json`. [source-verified]
- **W-01 (partial):** the crop ET branch reads `isEventActive` (`agronomy.ts:769`), not `droughtActiveForState`, so a regime-only drought is invisible to crops. [source-verified]

## How to fix

Publish `etActualMm`, `etPotentialMm`, `etDemandMm` and a 7-day `drySpellOutlook`; route the crop ET branch through `droughtActiveForState`; add `get_climate` to fallback JSON.

## Renewal (current source)

Stage is largely functional: `observe.ts:874-880`/`observe-views.ts:1946-1968` now publish ET flux, Ky stage and `kyStageFallback` (W-06/W-07 resolved). Remaining: the default seed sees no drought (F1); a public arming tool exists but is not part of the default season.

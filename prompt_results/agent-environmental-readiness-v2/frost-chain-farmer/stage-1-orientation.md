# Stage 1 — Orientation (tender crops, stage, forecast lows)

## What the agent needs

The agent must see frost-tender crops, the stand stage and forecast night lows before damage occurs.

## What works

- `FROST_TENDER_CROPS` (`water-rights.ts:866-874`) lists 7 tender crops; `PLANTING_FROST_HARDINESS_C` (`:883-886`) publishes oats/barley hardiness. [source-verified]
- `get_field_status` publishes `vernalizationProgress`/`vernalizationSatisfied` and frost state; `get_climate` is registered (`advanced-systems.ts:1950`). [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Planting timing and weather losses`, `lat.md/weather.md#Weather and climate#Forecasts`, `lat.md/land-water.md#Land, leases, and water#Irrigation hazards and frost`. [source-verified]

## What is broken or missing

- **C-05 (Medium-High):** three disagreeing tables: `water-rights.ts:866-874` (7 tender crops), a private `FROST_TENDER_CROPS` in `weather.ts:46` (5 crops) used by the harvest gate, and `hardinessThresholdC` in `agronomy.ts:211` (third scheme). Gating and kill disagree on which crops are tender. [source-verified]
- `get_climate` is absent from `input-schema-fallbacks.json`; forecast lows are not in `FieldObservation`. [source-verified]

## How to fix

Export one tender/hardiness table consumed by gating, harvest and kill; publish forecast night lows and add `get_climate` to fallback JSON.

## Renewal (current source)

Stage is functionally complete: `FROST_CROP_HARDINESS_C` (`water-rights.ts:865`) is exported and `PLANTING_FROST_HARDINESS_C` aliases it, resolving C-05. `get_extreme_outlook`/`arm_disaster_campaign` provide event perception; `get_climate` is still absent from the fallback JSON.

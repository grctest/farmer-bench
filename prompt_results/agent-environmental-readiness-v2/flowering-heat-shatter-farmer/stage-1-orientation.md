# Stage 1 — Orientation (flowering date and heat/dryness outlook)

## What the agent needs

The agent must see GDD progress, a predicted flowering date and a heat/dryness outlook before the sensitive stage is entered.

## What works

- `predictedFloweringDayFor` (`src/farmbench/engine/phenology.ts:23-50`) derives a flowering day, published in observation (`observe-views.ts:2070-2072`). [source-verified]
- `forecastWeatherWithConfidence` (`weather.ts`) publishes tMax intervals; `get_field_harvest_outlook` predicts harvest moisture per field from field-resolved weather (`tools/registry/quotes.ts:1043-1085`). [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Planting timing and weather losses`, `lat.md/weather.md#Weather and climate#Climate regimes`, `lat.md/information-programs.md`. [source-verified]

## What is broken or missing

- **F-02 (High):** no heat-forecast steering tool. `predictedFloweringDayFor` uses a flat `CALIBRATED_DAILY_GDD = 12` (`phenology.ts:14,23-50`); `get_planting_thermal_advice` is phantom (fallback JSON only, no handler); no p10/p50/p90 tMax projection is composed with the crop threshold. [source-verified]
- **F-05 (partial):** `FieldObservation` has no `shatterRiskPct`; the new outlook tool predicts moisture but labels nothing as shatter risk. [source-verified]

## How to fix

Register a planting/heat advice tool that projects the flowering window against forecast tMax percentiles and the calibrated crop threshold, and publish `shatterRiskPct` in observation.

## Renewal (current source)

Stage is partly functional: predicted flowering day and `get_field_harvest_outlook` are live, but `get_planting_thermal_advice` remains fallback-only with no handler (F3) and `shatterRiskPct` is absent (F4). No heat-forecast steering read exists.

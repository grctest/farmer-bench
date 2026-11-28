# Stage 4 — Infection pressure

**Verdict: Consequential at settlement; invisible before the loss.**

## Design intent

`lat.md/precision-agronomy.md#Pest pressure` expects wetness to convert into infection pressure on the stand.

## Traced caller chain

`diseaseInfectionPressure` (`pests.ts:504`) → `stand.infectionPressure` → agronomy debit (`agronomy.ts:1172-1179`) and `diseaseSeverityYieldFactor` at settlement (`crop-completion.ts:2060,2075`).

## What works (evidence)

- [source-verified] Humidity-driven infection reaches the lot for corn/soybean with a grade downgrade (`crop-completion.ts:2050-2064`); dry-bean sclerotinia is fungicide-treated (`:2065-2083`).

## What is broken or missing for an AI agent (evidence)

- [source-verified] Pressure is written in the same tick the debit is applied (`agronomy.ts:1172-1179,1471-1473`); no forecast/threshold; only crops with a `kind === disease` profile get pressure (`crop-zones.ts:1486-1495`).

## How to fix

- Add `infectionPressureForecast`/`economicThreshold` from `forecastWeatherWithConfidence` and PEST_PROFILES with `enablingTool: scout_field`; publish threshold/adequacy.

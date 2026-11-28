# Stage 6 — Greenhouse parallel

**Verdict: Functional, coarse.**

## Design intent

`lat.md/crops.md#Greenhouse climate and IPM` expects covered-crop humidity to drive disease.

## Traced caller chain

`greenhouseDiseaseFactorForDay` (`greenhouse-climate.ts:215`) → `greenhouseSettlementDiseaseFactor` → agronomy (`agronomy.ts:1174-1178`).

## What works (evidence)

- [source-verified] `targetHumidityPct` is settable (`manage_greenhouse`) and the factor blends outside RH by mode.
- [source-verified] `greenhouseSettlementDiseaseFactor` is called by agronomy.

## What is broken or missing for an AI agent (evidence)

- [source-verified] Fixed exchange (0.35 vent / 0.12 otherwise), three modes, no greenhouse pressure forecast.
- [source-verified] `greenhouse-climate.ts:224` uses `dailyWeather`, not `weatherForRunDay`.

## How to fix

- Add a bounded vent rate and a `greenhouseDiseaseRisk` read; use regime-aware weather.

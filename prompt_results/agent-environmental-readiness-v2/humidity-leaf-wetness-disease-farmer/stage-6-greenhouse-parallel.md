# Stage 6 — Greenhouse parallel

**Verdict: Functional but coarse and regime-blind.**

## Design intent

`lat.md/crops.md#Greenhouse climate and IPM` expects covered-crop humidity to raise a real disease factor, with `manage_greenhouse` exposing vent/heat/closed and humidity targets.

## What works

- [source-verified] `greenhouseDiseaseFactor` (`engine/greenhouse-climate.ts:196-208`) raises pressure above `MOLD_HUMIDITY_THRESHOLD` (78%), reduced by beneficial releases; `greenhouseDiseaseFactorForDay` (`:215-234`) blends stored humidity with outside RH; `greenhouseSettlementDiseaseFactor` (`:257-276`) is called by agronomy (`agronomy.ts:1154-1158`), so the factor is not cosmetic.
- [source-verified] `manage_greenhouse` (`tools/registry/greenhouse.ts#greenhouseToolEntries`) sets mode and `targetHumidityPct`; observation publishes `diseaseFactor` (`observe-views.ts:1674`).

## What is broken or missing for the agent

- [source-verified] `greenhouse-climate.ts:224` uses raw `dailyWeather(seed, day)` (not `weatherForRunDay`), so a heat/drought regime changes settlement weather but not the RH blended into the greenhouse (Y-04 residue).
- [source-verified] Exchange is fixed at 0.35 vent / 0.12 otherwise (`:225`) and there is no greenhouse pressure forecast in observation (Y-07).

## How to fix

- Pass `weatherForRunDay` (with `state.climate`) into `greenhouseDiseaseFactorForDay`, add an optional bounded vent-rate argument, and publish `greenhouseDiseaseRisk` in the field observation.

## Renewal (current source)

Stage is functional but coarse: `greenhouseSettlementDiseaseFactor` is consumed by agronomy (`agronomy.ts:1154-1158`) and the factor is observed (`observe-views.ts:1674`), but `greenhouse-climate.ts:224,258` still uses raw `dailyWeather` (F2) and exchange is fixed with no pressure read (F4).

# Stage 4 — Infection pressure

**Verdict: Functional for crops with a disease profile.** Wetness hours, thermal time and inoculum convert into a bounded pressure that lowers realized quality; recent fungicide reduces it.

## Design intent

`lat.md/precision-agronomy#Pest pressure` says disease risk drives scouting; `pests.ts` publishes `diseaseInfectionPressure` from degree-days and canopy wetness.

## Traced caller chain

`crop-zones.ts#cropWeatherStress:1486-1510` → `profileForCropState(cropId, {…disease: stand.infectionPressure ?? 0}, {stage})` (disease profile only) → `diseaseInfectionPressure({profile, degreeDays: stand.gddAccrued, leafWetnessHours, inoculum})` → `× (recentFungicide ? 0.3 : 1)` → `infectionPressure` → `agronomy.ts:1172-1179` disease factor → `fieldPestQuality` division (`agronomy.ts:584-585,606-633`).

## What works (source-verified)

- `diseaseInfectionPressure` multiplies `thermal × wetness × canopy × (0.6 + 0.4×inoculum)`, with wetness ramping between half and full of the profile's `leafWetnessThresholdHours` (`pests.ts:525-539`).
- Shipped disease profiles cover corn (gray leaf spot, 12 h), soybean (white mould, 16 h), winter wheat/barley (fusarium, 15 h), potato (late blight 10 h, blackleg 14 h) and dry bean/sunflower (sclerotinia, 12 h) (`pests.ts#PEST_PROFILES:128-255`).
- Inoculum is derived from prior seasons of the same crop in field history (`crop-zones.ts:1504-1509`), so rotation matters.
- A completed fungicide spray within 21 days cuts pressure to 0.3× (`crop-zones.ts:1496,1510`, `sprayedRecently:1524-1537`).

## What is broken / missing for an AI agent (source-verified)

- Only a profile whose `kind === 'disease'` and whose persisted pressure is the leading component wins (`crop-zones.ts:1486-1495`); a crop with no disease profile gets `infectionPressure = 0` regardless of extreme wetness, so the lens has no effect there.
- `agronomy.ts:1179` passes `diseaseFactor = greenhouseFactor × (1 + 0.5 × infectionPressure)` into `fieldPestQuality`, whose `withDisease` divides quality by that factor (`agronomy.ts:584-585`), capping the per-night quality debit at ~33%; `yield.ts#diseaseSeverityYieldFactor:437-449` (up to 25% loss) is a separate helper with no production caller.
- The pressure is written to the stand and observed only after the same tick's quality debit (Stage 1), so an agent cannot act before loss.

## How to fix

Publish an `infectionPressureForecast` from the next-night forecast and the stand's profile, and a `maxDiseaseLossPct` band shared with `diseaseSeverityYieldFactor` so the production debit is a published, bounded value. Route or delete the uncalled severity helper.

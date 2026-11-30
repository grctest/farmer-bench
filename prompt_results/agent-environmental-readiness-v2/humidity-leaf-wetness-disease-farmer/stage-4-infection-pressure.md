# Stage 4 — Infection pressure

**Verdict: Live and consequential, but profile-gated.**

## Design intent

`lat.md/precision-agronomy.md#Pest pressure` expects wetness hours to convert into disease infection pressure that reaches crop quality and yield.

## What works

- [source-verified] `diseaseInfectionPressure` (`engine/pests.ts:504-540`) combines degree-days, wetness above a threshold, canopy susceptibility and inoculum into 0..1; `pestDegreeDayPressure` delegates to it for `kind === 'disease'` (`pests.ts:555-562`).
- [source-verified] `cropWeatherStress` persists `infectionPressure` (`crop-zones.ts:1496-1524`), and `agronomy.ts:1150-1164` folds `1 + 0.5 * infectionPressure` into `fieldPestQuality` before the quality debit; `crop-completion.ts` settles corn/soybean humidity infection (previous Y-03 gap stays resolved).

## What is broken or missing for the agent

- [source-verified] `crop-zones.ts:1496-1500` only selects a `kind === 'disease'` profile; crops without a disease profile get zero pressure even on a saturated canopy (Y-05).
- [source-verified] Pressure is written at settlement, so the agent cannot see it before the loss lands (Y-01).
- [source-verified] `pestObservationAlerts` (`pests.ts:352-404`) raises an `spray_field` alert from a persisted scouting read, not from a forward pressure estimate.

## How to fix

- Add disease profiles for the remaining susceptible crops (or a generic wetness-driven profile) and publish a forecast pressure with an enabling tool before the nightly settlement.

## Renewal (current source)

Stage is functionally consequential: `diseaseInfectionPressure` (`pests.ts:504-540`) reaches `fieldPestQuality` (`agronomy.ts:1150-1164`) and settlement. Forecast pressure is now published by `pestForecastAlerts` (former Y-01 resolved); profile gating and threshold visibility remain F3.

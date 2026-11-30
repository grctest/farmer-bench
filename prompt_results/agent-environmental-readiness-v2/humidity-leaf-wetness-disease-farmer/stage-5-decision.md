# Stage 5 — Decision

**Verdict: Functional; economics surfaced, forecast missing.**

## Design intent

`lat.md/tool-catalog.md#Field and animals` promises `scout_field` and `spray_field` as reachable, mutating tools; `lat.md/precision-agronomy.md#Pest pressure` expects treatment decisions to follow economic thresholds.

## What works

- [source-verified] `scout_field` (`tools/registry/field-work.ts:437+`) persists a scouting entry with `treatment: { treat, economicThreshold, currentPressure, profileId }` and an `epidemiology` block (`:622-688`), and gates on a closed spray work window (`registry-work-orders.ts:415-424`).
- [source-verified] `pestTreatmentDecision` (`engine/pests.ts:566+`) prices treatment from preventable loss vs cost; `pestObservationAlerts` surfaces an above-threshold read with `enablingTool: 'spray_field'`.
- [source-verified] `spray_field` mutates work orders and `recentFungicide`, which `cropWeatherStress` reads to suppress infection pressure next night.

## What is broken or missing for the agent

- [source-verified] `epidemiology.pressure` is `stand.infectionPressure ?? 1 - quality` (`field-work-advisory.ts:151-159`) — yesterday's settled value, not a forecast from `forecastWeatherWithConfidence` (Y-01).

## How to fix

- Add a `forecast: true` branch to `pestEpidemiologyAdvice` that computes pressure from forecast RH/rain and the same disease profile, and surface `sprayRecommendation` with `enablingTool: 'scout_field'`.

## Renewal (current source)

Stage is functional: `scout_field` persists treatment with `economicThreshold` and `spray_field` mutates `recentFungicide` to suppress next-night pressure. `pestAdvisoryPressure` (`pests.ts:634`) feeds the advisory and `pestForecastAlerts` provides forward pressure; the former reactive-only gap is resolved.

# white_mould - verification record

## Setup

- Workspace `/workspace/farmer-bench` only; seed `42`, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.
- Runtime behaviour **not re-probed**: no dispatcher probe, app run or model provider; no `bun test` or full check chain (batch rules).

## Evidence classes

- **source-verified** for stage claims and findings.
- **committed-artifact** for `lat.md` intent (`precision-agronomy.md:47-59`).
- **historical** for the older white-mould run, read as a lead before replacement.
- **runtime-probed**: none.

## Sources read

Design docs: all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md` (the four prompt-named docs absent from this checkout are noted in the goose verification and apply here).

Source: `src/farmbench/engine/pests.ts` (whole pressure/economics surface incl. `PEST_PROFILES`, `diseaseInfectionPressure`, `profileForCropState`, `pestObservationAlerts`, `pestSettlementEconomics`, `CROP_SPRAY_WINDOWS`), `crop-zones.ts` (`cropWeatherStress`, telemetry), `agronomy.ts` (`pestPressureComponents`, `fieldPestQuality`, `fieldMoaResistance`, tick call sites), `phenology.ts`, `crop-completion-harvest.ts` (disease settlement), `yield.ts` (`diseaseSeverityYieldFactor`), `beneficials.ts`, `application-constraints.ts`, `spatial-nutrients-spray-health.ts`, `observe-alerts.ts`, `observe-views.ts`, `state/invariants.ts`, `tools/registry/field-work.ts`, `tools/registry/field-work-advisory.ts`, `tools/registry-work-orders.ts`, `tools/work-order-label-checks.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`.

## Checks and limits

Read-only inspection and arithmetic; only this target folder was written. No runtime evidence; the economic note is an upper-bound calculation, not a seed run. No EIO encountered.

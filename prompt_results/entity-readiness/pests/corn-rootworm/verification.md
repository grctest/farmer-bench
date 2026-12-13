# corn_rootworm - verification record

## Setup

- Workspace `/workspace/farmer-bench` only; seed `42`, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.
- Runtime behaviour **not re-probed**: no dispatcher probe, app run or model provider; no `bun test` or full check chain (batch rules).

## Evidence classes

- **source-verified** for stage claims and findings.
- **committed-artifact** for `lat.md` intent (`precision-agronomy.md:47-59`).
- **historical** for the older corn-rootworm run, read as a lead before replacement.
- **runtime-probed**: none.

## Sources read

Design docs: all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md` (the four prompt-named docs absent from this checkout are noted in the goose verification and apply here).

Source: `src/farmbench/engine/pests.ts` (whole pressure/economics surface, `PEST_PROFILES`, `profileForCropState`, `pestSettlementEconomics`, `pestObservationAlerts`, advisory helpers), `agronomy.ts` (`pestPressureComponents`, `fieldPestQuality`, `fieldMoaResistance`, the tick call sites), `phenology.ts` (quality product, season index, stress weights), `crop-zones.ts` (`cropWeatherStress`), `crop-completion-harvest.ts` (pest and disease settlement), `crop-valuation.ts`, `yield.ts`, `beneficials.ts`, `application-constraints.ts`, `spatial-nutrients-spray-health.ts`, `observe-alerts.ts`, `observe-views.ts`, `state/invariants.ts`, `state/invariants-extra.ts`, `tools/registry/field-work.ts`, `tools/registry/field-work-advisory.ts`, `tools/registry-work-orders.ts`, `tools/work-order-label-checks.ts`, `tools/input-schema-fallbacks.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`.

## Checks and limits

Read-only source inspection and arithmetic; only this target folder was written. No runtime evidence: the dispatcher, the ledger and a full season are source arguments, not observations. The economic note is an upper-bound calculation, not a seed run. No EIO encountered.

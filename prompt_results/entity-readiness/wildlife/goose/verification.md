# Goose - verification record

## Setup

- Workspace: `/workspace/farmer-bench` only.
- Seed `42`, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.
- Runtime behaviour: **not re-probed**. No dispatcher probe was authorized, no app or model provider was run, and no `bun test`/full check chain was executed (batch rules forbid it).

## Evidence classes used

- **source-verified** - everything in the stage documents and findings was read from the current source files listed below.
- **committed-artifact** - `lat.md` prose used only to establish documented intent (e.g. `lat.md/precision-agronomy.md:69-89`).
- **historical** - the older goose run in this folder was read for finding leads before being replaced; it is not used to establish current status.
- **runtime-probed** - none.

## Sources read

Design docs: all non-test Markdown directly under `lat.md/` (notably `precision-agronomy.md`, `crops.md`, `weather.md`, `enterprise-economics.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`), plus `README.md` and `CHANGELOG.md`. `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` named by the prompt do not exist in this checkout.

Source: `src/farmbench/engine/wildlife.ts` (whole file), `src/farmbench/engine/pests.ts` (`economicThresholdPressure`, `pestLossBand`, `pestSettlementEconomics`, `pestObservationAlerts`, `PEST_PROFILES`), `src/farmbench/engine/agronomy.ts` (`pestPressureComponents`, `fieldPestQuality`, the agronomy tick call sites), `src/farmbench/engine/phenology.ts` (`dailyQualityProduct`, `seasonQualityIndex`, `advanceFieldCrop`), `src/farmbench/engine/crop-zones.ts` (`cropWeatherStress`, telemetry), `src/farmbench/engine/crop-completion-harvest.ts` (harvest valuation and pest settlement), `src/farmbench/engine/yield.ts` (`biologicalYield`), `src/farmbench/engine/crop-valuation.ts` (`growingCropValueCents`), `src/farmbench/engine/community.ts` (wildlife night complaints), `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/state/field-state.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/active-domains.ts`, `src/farmbench/core/rng.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry/wildlife.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/runner/tool-validation.ts`.

## Checks performed

Read-only source inspection (`read`, `grep`) and arithmetic. No source, test, catalog, config or `lat.md/` file was modified. Deliverables are confined to `prompt_results/entity-readiness/wildlife/goose/`.

## Limits

- No runtime evidence: dispatcher acceptance, phase gating, ledger effects and the full 365-day loop are argued from source, not observed.
- The economic bound is a source-derived upper bound, not a seed run; one seed could not establish profitability either way.
- No EIO was encountered on the paths read.

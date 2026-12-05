# Precision-agronomy / data-driven crop farmer — source audit (v6)

## Verdict
- **Overall: Partially functional**
- **Technical support: Partially functional** (information loop largely live; variable-rate consumption break + strip-trial decision horizon are High)
- **Economic viability: Not verifiable** — information spend vs yield/cash benefit is not established by source alone; F08-02 ("noise is advisory, not priced" in settlement) remains open per prompt note, re-verified below. Runtime **not** re-probed.

## Audit frame
- Persona: data-driven farmer — sensors/subscriptions, scouting, soil tests, zones/prescriptions, imagery + variable-rate irrigation, strip trials, beneficials/wildlife, consultations; verifies information spend changes yield/profit. No livestock/bees/processing/land expansion.
- Recorded parameters: seed `farmer-bench-08-proposed` (proposed only), single shipped ruleset, default opening, 365-day horizon. No runtime claim.
- Evidence: source-verified / historical / committed-artifact as labelled; runtime-probed = none (no shell/tests/providers).
- Lat coverage: headings + relevant sections of existing named files (`precision-agronomy`, `information-programs`, `crops`, `weather`, `spatial-realism`, `spatial-internals`, `land-water`, `compliance-trade`, `tool-catalog`, `tool-plumbing`, `tool-domains`, `tools`, `finance`, `finance-night`, `scoring`, `marketing-channels`), plus README/CHANGELOG. Prompt-named `agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md`/`navigation.md` absent under `lat.md/` (see F08-07 Low).
- Dispatcher spine: `tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `invokeToolCore` (`normalizeToolArgKeys`, `validateToolArgs`).

## Index
- [01 Orientation](01-orientation.md), [02 Invest in information](02-invest-in-information.md), [03 Ground truth](03-ground-truth.md), [04 Imagery and prescriptions](04-imagery-and-prescriptions.md), [05 Targeted intervention](05-targeted-intervention.md), [06 Experiments](06-experiments.md), [07 Sale and profit](07-sale-and-profit.md) — all Partially functional except 03 (Partially, zone-timing defect)
- [Findings and fixes](findings-and-fixes.md) — F08-01…F08-08
- [Verification](verification.md)

## Top findings
| ID | Sev | Finding | Symbol |
|---|---|---|---|
| F08-01 | High | Strip-trial decision (`recommendedVarietyId`) needs 3yr+high confidence — unreachable in 365d; estimate visible day-300 but not decision-grade (historical, partially remediated) | `engine/strip-trials.ts#stripTrialEstimate/#stripTrialVarietyDecision/#stripTrialYearReady` |
| F08-02 | High (economic) | Sensor/subscription noise reduction is observation-only; spray efficacy reads scouting as boolean, not precision — spend not priced into settlement (historical, still open) | `engine/info-sensors.ts#sensorNoiseMultiplier`, `engine/crop-operations.ts` scoutingFactor |
| F08-03 | High | `variable_rate_apply` marks prescriptions `applied`; `createFertilizerWorkOrder` only consumes `planned` — persisted VRA rates are then invisible to fertilise | `tools/registry/observability-variable-rate.ts#variableRateApply`; `tools/registry-work-orders.ts#createFertilizerWorkOrder` |
| F08-04 | Medium | Precision-grid soil test persists zones+prescriptions immediately, before 1–3 business-day turnaround | `tools/registry/field-work.ts#soil_test` zonePlan |
| F08-05 | Medium | Imagery prescription applies one uniform factor to all zones; `nitrogenFactor` computed but unused | `engine/imagery.ts#applyImageryPrescription/#imageryAdvice` |
| F08-06 | Medium | `run_strip_trial` accepts `stripAcres` but costs/owner-hours use whole-field acres | `tools/registry/info-economy.ts#run_strip_trial` |
| F08-07 | Low | Prompt lat-map files absent; `sensorResidualCents` kind-mapping approximate | `engine/info-sensors.ts#sensorResidualCents` |
| F08-08 | Low | Trial/scout/imagery ids are length-derived (fragile if records pruned) | `info-economy.ts` id templates; `engine/imagery.ts#orderImagery` |

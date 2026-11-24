# Findings and fixes — rotation-planner farmer (v4)

Severity-ranked, re-derived against current source. v1/v2 have no folder for prompt 89; v3 findings were consulted and each item re-verified. Probe basis: one light seed-1 dispatcher probe from `/tmp/opencode/v4-probe.ts` confirming `record_farm_plan` amend + `end_phase` do not crash; all other findings are **source-verified, runtime not re-probed**. No probe result is fabricated.

## Status summary

| ID | Severity | v3 | v4 | One-line change |
|---|---|---|---|---|
| F-02 | High | NEW | FIXED | Farm-plan revisions accepted by handler and invariant. |
| F-01 | Critical | still-open | PARTIAL | Seeds 2/3 profitable, seed 1 −478,835c; floor enforced. |
| F-03 | High | still-open | still-open | No rotation readouts. |
| F-04 | High | still-open | still-open | History written at harvest; one season cosmetic. |
| F-05 | Medium | still-open | still-open | Continuous-corn ceiling dead. |
| F-06 | Medium | still-open | still-open | Zone-history rotation unwired. |
| F-07 | Medium | NEW | still-open | Numeric crop-plan args camelCase-only. |
| F-08 | Medium | still-open | still-open | Crop-plan amendment silent replace. |
| F-09 | Low | still-open | still-open | Acceptance advisory. |
| F-10 | Info | FIXED | FIXED | Rotation quality penalty wired. |
| F-11 | Info | FIXED | FIXED | Core planning/settlement works. |

## F-02 — High — FIXED

**Evidence.** `recordFarmPlan` (`src/farmbench/engine/farm-plan.ts:109-154`) validates `amend:true` against a prior current-year plan and appends `revision`/`supersedes` (`:138-143`). `assertFarmPlanState` (`src/farmbench/engine/state/invariants-extra.ts:1321-1366`) now uses `currentByYear`/`supersededTargets` so revisions are valid instead of throwing `farm plan ... is invalid`. Seed-1 probe: `record_farm_plan` OK → `amend:true` OK → `end_phase` OK. **Fix.** None.

## F-01 — Critical — PARTIAL

**Evidence.** `docs/reference/scripted-year-baseline.json` seed 1 −478,835c, seeds 2/3 +945,707c/+1,469,650c, floor enforced by `scripts/check-reference-year.ts`. **Fix.** External fixed-cost/yield calibration before any new floor.

## F-03 — High — still-open

**Evidence.** No tool/observation caller for `rotationAcceptance` (`field-history.ts:66`), `yearsSinceHistoryCrop` (`:32`) or `rotationDiversityIndex` (`:120`); `get_field_status` returns raw history only. **Fix.** Add `get_field_rotation` and history/diversity fields to `FieldObservation` (`observe.ts:169,648`).

## F-04 — High — still-open

**Evidence.** `withFieldHistory` is called only at harvest (`src/farmbench/engine/crop-completion.ts:1225,1248`) at the same year index; the reference year harvests one lot. **Fix.** Feed current-year harvest history into the next planting's initial quality or score across years.

## F-05 — Medium — still-open

**Evidence.** `continuousCornYieldFactor` (`src/farmbench/engine/yield.ts:223`) has no caller in settlement. **Fix.** Multiply harvest yield by it, deriving consecutive corn years from `field.fieldHistory`.

## F-06 — Medium — still-open

**Evidence.** `zonedRotationPenaltyFactor` (`field-history.ts:339`) reads `field.zoneHistories`, but no gameplay writer exists; zone harvests update `zone.priorCropHistory` instead. **Fix.** Write `field.zoneHistories` from zone history at harvest and call `rotationPenaltyForZone` in zone growth.

## F-07 — Medium — still-open

**Evidence.** `src/farmbench/tools/registry/field-work.ts:1292` uses `num('plannedAcres')` with no snake_case alias. **Fix.** Use alias-aware numeric reads and reject zero-acre plans.

## F-08 — Medium — still-open

**Evidence.** `recordCropPlan` (`src/farmbench/engine/crop-plan.ts`) drops the prior same-field/year plan before appending; no revision/supersedes or variance reference is passed. **Fix.** Mirror `farm-plan.ts:110-143` and add a `get_field_plan_variance` tool.

## F-09 — Low — still-open

**Evidence.** `rotationAcceptance` returns `accepted: true` at `field-history.ts:110` by design. **Fix.** Document as advisory or add an opt-in strict gate.

## F-10 / F-11 — Info — FIXED

**Evidence.** `refinedRotationQualityFactor` is applied at `src/farmbench/engine/agronomy.ts:1002`; core crop-plan, tillage, plant/harvest and 1460-tick clock work on seed 1. **Fix.** None.

## v3 findings closed by applied fixes

F-02 is verified closed by the post-v3 plan-amendment invariant fix. F-01 is partially closed by the reference-year rebalance. F-10 and F-11 remain verified working. F-03, F-04, F-05, F-06, F-07, F-08 and F-09 remain open. No NEW or REGRESSED defects in v4.

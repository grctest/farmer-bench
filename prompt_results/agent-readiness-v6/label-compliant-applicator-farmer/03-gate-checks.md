# 84 / Stage 3 — Gate checks

Trace: `spray_field` (`tools/registry/field-work.ts:345-443`) →
pre-gates (closed window, drift decision, `sprayThresholdBlock`, label-rate
pre-check, duplicate-spray) → `createSprayWorkOrder`
(`tools/registry-work-orders.ts:1708-2094`) → zone/standard blocks →
`applySprayLabelChecks` (`tools/work-order-label-checks.ts:91-263`) →
`createOperationWorkOrder` → optional immediate activation.
Pure checker: `checkApplicationLabel` (first refusal) and
`applicationViolationReasons` (full scan),
`engine/application-constraints.ts:521-649,1487-1567`.

## Evidence matrix

| Gate | Trace | Evidence | Verdict |
|---|---|---|---|
| Exposed | `spray_field` M/A/E with hand schema (`field-work.ts:355-359`); `REQUIRED_TOOL_ARGS.spray_field` requires field/product/rate alternatives (`tools/registry.ts:287-291`) | source-verified | Pass |
| Pure checker first refusal | `checkApplicationLabel` order: wind → drift → inversion → rainfast → temperature → max-rate → annual → RUP → stage-cutoff → crop → stage-window → plant-back → pollinator → buffer → PHI → REI (`application-constraints.ts:525-648`) | source-verified | Pass (pure) |
| Full scan at booking | `applySprayLabelChecks` merges first-refusal into `applicationViolationReasons` and `recordViolation`s each mapped reason (`work-order-label-checks.ts:183-204`); unmapped reasons (PHI/REI/STAGE_WINDOW have no violation-kind mapping there — `violationKindForLabelReason:25-53` returns undefined → skipped) still warn | source-verified | Pass with note |
| Legal context provenance | `sprayLegalContextWithBuffer` (`tools/work-order-planning.ts:432-527`): **caller number wins** over derived for harvestDay/hoursSinceApplication/plantBackElapsedDays/distance; bufferM caller-settable | source-verified | **Fail — F1 (L-02, High)** |
| Operator cert in label gate | `applicatorCertified = operatorId empty or 'W-owner' ? true : has sprayer_applicator` (`work-order-label-checks.ts:141-144,399-402`) — RUP cut is auto-passed for owner/no-operator at the label layer (activation binding enforces certs separately; not fully traced here) | source-verified | Partial — Low (F6) |
| Stage provenance | Caller `growthStageAtApplication` must equal the field's current stage or `VALIDATION_ERROR` (`registry-work-orders.ts:1755-1776`) — caller cannot forge stage; gate itself uses field stage | source-verified | Pass |

## F1 (L-02) at creation

`sprayLegalContextWithBuffer` returns caller values whenever
`typeof === 'number'` (`work-order-planning.ts:503-526`). An agent that
supplies `harvestDay: 364`, `hoursSinceApplication: 999`,
`plantBackElapsedDays: 999`, or `distanceToSensitiveM: 100000` sails through
PHI/REI/PLANT_BACK/BUFFER blocks that state-derived stamps would refuse.
The `spray_field` description claims the opposite ("optional caller timing
values override the derived ones but **cannot waive an active state stamp**",
`field-work.ts:353`) — materially misleading. Derived fallbacks themselves
are sound (pending-harvest dueDay `:456-469`, REI remaining ticks `:481-488`,
plant-back ordinal `:489-495`, neighbour distance `:496-501`) — they are
simply subordinate to caller numbers.

## Stage verdict: Partial

Checker and booking policy are live and stage/forgery-proof for crop stage,
but the four hard-gate inputs are caller-overridable at creation.

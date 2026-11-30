# Orientation — honey farmer

**Verdict: Partially functional — no dedicated grade/standing status alias (HNY-03).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `get_apiary_quality`, `get_bee_treatment_guard`, `manage_bees inspect`, `get_observation`, `get_profit_levers` | registries live | source-verified |
| Reachable | opening-state apiary predicates | status tools reachable | source-verified |
| Observation | colony strength, mite/withdrawal, split readiness, winter risk, bloom, buyer standing | live | source-verified |
| Grade/standing alias | no `get_honey_grade`/`get_buyer_standing` (HNY-03) | discovery via manage_bees/quality | source-verified |
| Economics | no apiary-only band | HNY-01 | committed-artifact |

## Trace

The agent can see colony strength, mite/withdrawal, split readiness, winter risk, bloom calendar and buyer standing, but grade/standing lack dedicated status aliases (HNY-03).

## How to fix

Add `gradeSource`/`ignoredArgs`/`standingAdjustedQuoteCents` to grade/standing results and surface in `get_apiary_quality`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — HNY-03 remains open in current source. Current relevant symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L`. Historical stage analysis above is retained; no runtime probe was run.

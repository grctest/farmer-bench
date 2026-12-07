# Herbicide carryover — verification record

## Fixed evidence setup
- Seed: **42** · Ruleset: **current** · Opening scenario: **standard diversified farm** · Horizon: **365 days**

## Verified (source-verified)
- `decayHerbicideCarryover` (`src/farmbench/engine/soil.ts:1324-1340`).
- Live decay caller + writeback (`src/farmbench/engine/agronomy.ts:1437-1441`, `1516`).
- Spray accrual (`src/farmbench/engine/crop-operations.ts:1103-1112`).
- Plant-back gate (`src/farmbench/tools/registry/field-work.ts:302-343`).
- Days helper (`src/farmbench/engine/application-constraints.ts:428-445`).
- Yield/grade reads (`engine/yield.ts:377`; `engine/crop-completion.ts:832`; `agronomy.ts:1752`).
- Observation (`tools/registry/observability.ts:434-444`; `engine/observe-alerts.ts:2164-2178`).
- Invariant (`engine/state/invariants.ts:624-642`).

## Could not verify
- Runtime plant-back refusal on a live dispatcher (not authorized).
- Economic magnitude of carryover drag.
- Whether unlabeled herbicide products are reachable in practice (catalog read not exhaustive).

## Queries used (no shell)
`decayHerbicideCarryover`, `carryoverPlantBackMet|carryoverPlantBackDays|CARRYOVER_PLANT_BACK_DAYS_PER_UNIT`,
`herbicideCarryover`, `weedChargeMemo|weedSpeciesTreatmentChargeCents`.

## Evidence-class summary
- source-verified: all material claims.
- committed-artifact / runtime-probed / historical: none.

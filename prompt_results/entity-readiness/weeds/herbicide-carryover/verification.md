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

## Enhancement pass

Re-derived each finding from current source (no runtime probe; fixed setup seed 42, current ruleset, "standard diversified farm", 365 days).

- **Re-verified (source-verified):** HC-01 `application-constraints.ts:428-445`, `field-work.ts:302-343`, `observability.ts:434-444`, `observe-alerts.ts:2164-2178`; HC-02 `crop-operations.ts:1103-1112`; HC-03 `agronomy.ts:1437-1441` vs `:1472`, writeback `:1516`; HC-04 `application-constraints.ts:430-438`, `:418-426`.
- **Corrected:** none.
- **Invalidated:** none.
- **New:** NEW-01 (Low) - the plant-back elapsed clock scans any `spray` order (`field-work.ts:307-324`), so a non-herbicide spray restarts it and a missing order history reads as elapsed 0; the precise `plantBackAppliedDay`/`plantBackAppliedYear` stamps (`crop-operations.ts:1095-1096`) are not used.
- **Could not re-verify:** runtime magnitude of carryover drag, dispatcher success, and reachability of unlabeled herbicides - these need a probe, which was not authorized.

Queries used (read/grep only): `CARRYOVER_PLANT_BACK_DAYS_PER_UNIT|carryoverPlantBackDays|carryoverPlantBackMet`, `herbicideCarryover`, `get_crop_guide`, `DEFAULT_HERBICIDE_CARRYOVER|decayHerbicideCarryover`, `plantBackAppliedDay|plantBackUntilDay`.

Evidence-class summary for this pass: source-verified 5 (4 original + NEW-01); runtime-probed none; committed-artifact none; historical none.

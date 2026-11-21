# Stage 5 — Termination

**Question:** can the agent terminate the cover for its N credit and residue, and is a `till` order on a no-till field refused with a useful reason?

## Intended behavior (design docs)

`lat.md/crops.md#Intercropping and polyculture`: `terminateIntercrop` banks the catalog per-cover N credit and residue; `intercropFactor` is 1 without an active companion. `lat.md/crops.md#Tillage strategy and field plans`: a `till` order on a no-till field is refused. `lat.md/land-water.md#Land, leases, and water#Crop history and rotation` and `lat.md/nutrient-herd-detail.md#Uptake shapes` describe rotation and immobilization guidance.

## What works now (verified, seed 1)

- **RN-6 FIXED:** `terminateIntercrop` now reads the published per-species credit, `const nitrogenKgHa = profile.nitrogenCreditKgHa` (`src/farmbench/engine/intercropping.ts:247-253`), and banks it through `applyNutrients` (`:255-260`) — no more flat 3%-of-biomass. Residue is 60% of biomass, forage is cleared, and the stand is marked terminated with year/day (`:261-267`). Probe: clover termination moved nitrate `3185 → 3240` (exact +55), residue to `1440`, forage to `0`, qualityFactor `0.93 → 1`, alerts `1 → 0`. Real mutation + settlement.
- **RN-12 FIXED:** the zoned/`terminate_cover` work-order path now banks N too. `applyCoverTerminationNitrogen` (`src/farmbench/engine/crop-operations.ts:803-809`) routes through `applyNutrients`; `zonedCoverTerminationNitrogenKgHa` (`:811-848`) acre-weights the zone credit; `applyCoverTermination` (`:850-890`) applies it for both whole-field (`coverCropNitrogenCredit`) and zoned covers. The old "credit stored as fake yield in history" behaviour is gone.
- **RN-8 FIXED:** `zonedRotationPenaltyFactor` (`src/farmbench/engine/field-history.ts:360-383`) acre-weights `rotationPenaltyForFieldZone` and is multiplied into `managementQuality` in `src/farmbench/engine/agronomy.ts:971-975`. The zone-aware rotation penalty now reaches crop quality; standard (zone-less) fields return 1, keeping legacy hashes stable.
- The `till`/`no_till` conflict is real and agent-visible (`TILLAGE_SYSTEM_CONFLICT`, `src/farmbench/tools/registry-work-orders.ts:178-184`).
- Termination is free (`data.costCents: 0`, `intercropping.ts:272`) and phase `M/A/E`.

## What is broken / missing now

- **RN-7 residual (still-open):** no completion-time re-check; only `no_till` refused, `strip_till` accepted (probe); no human-readable `reason`.
- **NEW RN-16 (Low):** no maturity window. A cover planted on day 1 can be terminated on day 2 for the same +55 kg N/ha and 60% residue while skipping the 60-day competition penalty — the agent can game the system by planting and immediately terminating repeatedly (subject to the one-active-cover rule, `intercropping.ts:104-109`).
- The whole-field `terminate_cover` path still stamps `lastTillageYearIndex`/`lastTillageDay` (`src/farmbench/engine/crop-operations.ts:881-887`), conflating cover termination with tillage history. The standalone `terminate_intercrop` tool does not.
- `coverCropNitrogenCredit` (`src/farmbench/engine/soil.ts:695-701`) still uses a flat 3% default, but it is now used only for whole-field `cover_mix`/`alfalfa` stands, not for the persona's `INTERCROP_PROFILES` cover. This is an internal consistency seam, not a persona blocker.
- `cerealRyeImmobilizationPenaltyLbAc` guidance (`lat.md/nutrient-herd-detail.md#Recommendations`, `src/farmbench/engine/nutrient-recommendations.ts`) is not reconciled with the termination credit; a late-terminated rye still banks a flat +25 rather than an immobilization-adjusted value.

## Exact fixes

1. Gate termination on `age >= 30` days or scale the credit by a published mineralization curve; align the rye credit with `cerealRyeImmobilizationPenaltyLbAc`.
2. Remove `lastTillageYearIndex`/`lastTillageDay` stamping from `applyCoverTermination` (`crop-operations.ts:881-887`) and move the till refusal into `applyFieldOperationCompletion` with a `reason` string and `strip_till` coverage (Stage 2 fix).
3. Extract one shared `applyCoverTerminationN(field, creditKgHa)` helper used by all three termination paths so whole-field and zoned effects cannot drift again (currently duplicated between `intercropping.ts:253-260` and `crop-operations.ts:803-809`).

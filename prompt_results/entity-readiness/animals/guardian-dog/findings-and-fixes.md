# Findings and fixes — guardian dog (re-audit 2026-11-28)

Evidence: **source-verified** by direct reads; no runtime probe. Severity per prompt §6. Verified-current items at end.

## GD-01 — Guardian registration path in the brief is stale (High)

`PREDATOR_CONTROLS` (`src/farmbench/engine/predation.ts:79-104`) contains only `electric_fence`, `night_penning`, `lighting`, `trap` (verified current); `installPredatorControl` returns `UNKNOWN_PRODUCT` for `guardian_dog` (`:480-483`). `predationRisk` explicitly filters legacy `guardian_dog` controls (`:399-401`). The live seam is instead `assignGuardian` (`:300-341`) writing `guardianHerdIds`, read by `assignedGuardianReduction` (`:268-290`) and consumed at `:406-413`; the tool description already documents this (`tools/registry/predation.ts:32`). The dog's protective effect is real, but the advertised registration path is not.
- **Fix:** update brief and `lat.md` references to cite `assignGuardian`/`perform_species_chore`/`assignedGuardianReduction`; remove any test expecting `guardian_dog` in `PREDATOR_CONTROLS`.
- **Positive regression:** assigned, freshly walked dog reduces `predationRisk` for the protected herd.
- **Negative regression:** `manage_predation action=install controlId=guardian_dog` returns `UNKNOWN_PRODUCT`; dead or stale-walked dog yields no reduction.

## GD-02 — `walk_guardian_dogs` is not in `CARE_TASK_SPECS` (Medium)

It is in `SPECIES_CHORES` (`species-husbandry.ts:136-142`) and exposed through `perform_species_chore` (`tools/registry/species-husbandry.ts:44`). `CARE_TASK_SPECS` (`care.ts:19-35`) has no such task.
- **Fix:** correct the brief/doc citation; do not add a duplicate care task that would double-charge wages.
- **Positive:** `perform_species_chore choreId=walk_guardian_dogs` charges 800¢ once and stamps the walk. **Negative:** `husbandry_task task=walk_guardian_dogs` is a validation error.

## GD-03 — Housing cap exists (stale "no cap" premise) (Medium)

`HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP = 4` (`livestock-constants.ts:10`, `:58`); buy-side cap is the same constant (`registry-livestock-sales.ts:1323`). A fifth dog returns `WORKING_DOG_LIMIT_EXCEEDED` (`:1478`).
- **Fix:** document the cap; keep the shared constant; do not treat the missing entry as unlimited.
- **Positive:** 4 dogs succeed. **Negative:** 5th refused before ledger.

## GD-04 — No dedicated working-dog health/thermal model (Low)

Health, feed and thermal paths are generic herd seams; no guardian-specific curve or ration entry exists.
- **Fix:** document generic behavior or add a working-dog profile. **Positive/negative:** underfed/unwatered dog degrades health via generic reserves; no crash on missing ration table.

## GD-05 — Redundant legacy control refresh in walk handler (Low)

`perform_species_chore` refreshes `controlId==='guardian_dog'` in `herd.predation.controls` (`species-husbandry.ts:302-311`), but `predationRisk` filters those out (`predation.ts:399-401`); only the `guardianWalk*` stamp matters (`:406-413`).
- **Fix:** remove the redundant refresh or reintroduce the control path deliberately; do not keep two silent sources of truth.
- **Positive/negative:** fresh walk changes risk; stale walk decays it.

## Verified as current (no finding)

- No saleable product/grade for `guardian_dog`; no money-mint path at source (`livestock-sale-gate.ts:274`, `livestock-processing.ts:738`).
- No growth curve, breeding window or ration entry: fails safe rather than crashing.
- Yard siting is a persisted, consequential welfare/efficacy input (`livestock-welfare.ts:88-133`).

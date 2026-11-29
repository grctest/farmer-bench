# Findings and fixes — guardian dog (rerun3 re-audit 2026-11-28)

Every current finding is **source-verified** by direct read; no runtime probe. Severity per prompt §6. Verified-current items at end.

## GD-01 — Guardian registration path in the brief is stale (High)

`PREDATOR_CONTROLS` (`predation.ts`) contains only `electric_fence`, `night_penning`, `lighting`, `trap`; `installPredatorControl` returns `UNKNOWN_PRODUCT` for `guardian_dog`, and `predationRisk` explicitly filters legacy `guardian_dog` controls. The live seam is `assignGuardian` writing `guardianHerdIds`, read by `assignedGuardianReduction` and `guardianWalkReduction`, consumed at `predationRisk`; the tool description (`tools/registry/predation.ts#manage_predation`) already documents this. The dog's protective effect is real, but the advertised registration path is not.
- **Fix:** update the brief and `lat.md` references to cite `assignGuardian`/`perform_species_chore`/`assignedGuardianReduction`; remove any test expecting `guardian_dog` in `PREDATOR_CONTROLS`.
- **Positive:** assigned, freshly walked dog reduces `predationRisk` for the protected herd.
- **Negative:** `manage_predation action=install controlId=guardian_dog` returns `UNKNOWN_PRODUCT`; dead or stale-walked dog yields no reduction.

## GD-02 — `walk_guardian_dogs` is not in `CARE_TASK_SPECS` (Medium)

It is in `species-husbandry.ts#SPECIES_CHORES` (`costCents:800`, `intervalDays:7`, `healthDelta:1`) and exposed through `perform_species_chore` (`tools/registry/species-husbandry.ts`). `care.ts#CARE_TASK_SPECS` has no such task.
- **Fix:** correct the brief/doc citation; do not add a duplicate care task that would double-charge wages.
- **Positive:** `perform_species_chore choreId=walk_guardian_dogs` charges 800¢ once and stamps the walk.
- **Negative:** `husbandry_task task=walk_guardian_dogs` is a validation error.

## GD-03 — Housing cap exists (stale "no cap" premise) (Medium)

`HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP = 4` (`livestock-constants.ts`); buy-side cap is the same constant (`registry-livestock-sales.ts`). A fifth dog returns `WORKING_DOG_LIMIT_EXCEEDED` before any ledger posting.
- **Fix:** document the cap; keep the shared constant; do not treat the missing entry as unlimited.
- **Positive:** 4 dogs succeed. **Negative:** 5th refused before ledger.

## GD-04 — No dedicated working-dog health/thermal model (Low)

Health, feed and thermal paths are generic herd seams; no guardian-specific curve or ration entry exists. Working state is nonetheless real: `guardianWalkReduction` reads persisted walk stamp, head, health and yard siting.
- **Fix:** document generic behavior or add a working-dog profile.
- **Positive/negative:** underfed/unwatered dog degrades health via generic reserves; no crash on missing ration table.

## GD-05 — Redundant legacy control refresh in walk handler (Low)

`perform_species_chore` refreshes `controlId==='guardian_dog'` in `herd.predation.controls` (`species-husbandry.ts`), but `predationRisk` filters those out (`predation.ts`); only the `guardianWalk*` stamp matters.
- **Fix:** remove the redundant refresh or reintroduce the control path deliberately; do not keep two silent sources of truth.
- **Positive/negative:** fresh walk changes risk; stale walk decays it.

## Verified as current (no finding)

- No saleable product/grade for `guardian_dog`; no money-mint path at source (`livestock-sale-gate.ts#livestockSaleGate`, `livestock-processing.ts#processorDeliveryAcceptance`).
- No growth curve, breeding window or ration entry: fails safe rather than crashing (`evaluateRation` returns completeness 1 for unknown species).
- Yard siting is a persisted, consequential welfare/efficacy input (`livestock-welfare.ts#herdWelfare`, `species-husbandry.ts#guardianWalkReduction`).

# Findings and fixes — guardian dog (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## Still open in current source

## GD-02 — MEDIUM — `walk_guardian_dogs` is not a `CARE_TASK_SPECS` id

**Finding.** It lives in `species-husbandry.ts#SPECIES_CHORES` (`costCents:800`, `intervalDays:7`, `healthDelta:1`) and is exposed through `perform_species_chore`; `care.ts#CARE_TASK_SPECS` has no such task. `tools/registry/species-husbandry.ts:44` advertises it.

**Fix.** Correct the brief/doc citation; do not add a duplicate care task that would double-charge wages.

**Positive regression.** `perform_species_chore choreId=walk_guardian_dogs` charges 800¢ once and stamps the walk. **Negative regression.** `husbandry_task task=walk_guardian_dogs` is a validation error.

## GD-04 — LOW — No dedicated working-dog health/thermal model

**Finding.** Health, feed and thermal paths are generic herd seams; no guardian-specific curve or ration entry exists, though `guardianWalkReduction` reads a persisted walk stamp, head, health and yard siting.

**Fix.** Document generic behaviour or add a working-dog profile.

**Positive regression.** An underfed/unwatered dog degrades health via generic reserves. **Negative regression.** No crash on a missing ration table.

## GD-05 — LOW — Redundant legacy control refresh in the walk handler

**Finding.** `perform_species_chore` refreshes `controlId==='guardian_dog'` in `herd.predation.controls`, but `predationRisk` filters those legacy controls out; only the `guardianWalk*` stamp matters.

**Fix.** Remove the redundant refresh or reintroduce the control path deliberately; do not keep two silent sources of truth.

**Positive regression.** A fresh walk changes risk. **Negative regression.** A stale walk decays it.

## Resolved since the prior audit

- **GD-01 (guardian registration path in the brief is stale, formerly High) — RESOLVED:** `predation.ts#assignGuardian:300` writes `guardianHerdIds`, `assignedGuardianReduction`/`guardianWalkReduction` are consumed by `predationRisk`, and `tools/registry/predation.ts:32` now documents `action=assign_guardian` (not an installable control).
- **GD-03 (no housing cap / stale premise) — RESOLVED:** `HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP = 4` and the buy-side cap is the same constant; a fifth dog is refused before ledger posting.
- **Species alias / welfare floor / procedure pricing — RESOLVED:** `normalizeCalibratedSpeciesId`, `WELFARE_MINIMUM_STANDARD` in `livestock-health.ts`, and `procedureAdjustedSaleCents` in the sale registry are live.

## Verified as current (not findings)

`predationRisk`, `installedSecurityCameras`-style condition checks on the guardian path, `guardianWalkReduction`, yard siting in `herdWelfare` and the no-sale path are live at source.

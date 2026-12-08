# Verification - guardian dog

## Method

Source-first audit of the current tree. Verified in this session:

- `WORKING_DOG_CAP = 4`, present in both `HERD_CAPACITY_CAPS` and `HERD_HOUSING_CAPS`; `WORKING_DOG_LIMIT_EXCEEDED` on a fifth dog.
- No `SPECIES_RATIONS` or `SPECIES_GROWTH_CURVES` entry for the dog; calibrated baseline `{0 market days, FCR 3, mortality 0.0002, manure 0.5}`.
- `guardianWalkReduction`: freshness decay from the persisted walk stamp, head and health factors, zero below 40% health.
- `guardianHerdReduction`: reads `guardianHerdIds`, validates live guardians, bounded max references.
- `assignGuardian`: the only writer, rejects dead/low-health dogs without mutation.
- `installPredatorControl`: profile/permit/record-cap validation.
- `advancePredationNight` runs in the Night pass.
- No product mapping to the dog in `speciesForLivestockProduct`.

## Not verified

- The sale-attempt rejection code (GD-F02) and the dog's cull/lifecycle row (GD-F03) - the relevant modules returned filesystem I/O errors repeatedly.
- Any runtime or economic outcome (no probe).

## Enhancement pass

Re-read every report file and re-derived the material claims from current source; no runtime probe (not authorized; runtime not re-probed).

Re-verified (source-verified):

- GD-F01: `HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP` (`livestock-constants.ts:16,64`), `HERD_CAPACITY_CAPS.guardian_dog` (`registry-livestock-sales.ts:1500-1509`), fifth-dog code `:1749-1761`.
- GD-F02: no dog row in `CULL_PRODUCT_BY_SPECIES` (`animal-enterprises.ts:148-156`) or the cull weight/price tables (`livestock-breeding.ts:116-140`); `defaultCullPriceCentsPerHead` returns 0 (`:148-166`); `sellLivestock` settles `OK` at 0 with no revenue posted (`registry-livestock.ts:2694-2977`). No money mint.
- GD-F03: `SPECIES_LIFECYCLE_BASELINES.guardian_dog` (`calibrated-livestock.ts:87-92`); no growth curve (`livestock-growth.ts:48-135`).
- NEW-01: `registerPredation` is the only predation-seam writer (`predation.ts:232-262`); purchase does not seed it (`registry-livestock-sales.ts:2054-2108`); the walk stamps it only when present (`species-husbandry.ts:453-481`); `guardianWalkReduction` and `assignGuardian` read it (`:590-634`, `predation.ts:272-345`).
- NEW-02: `CARE_TASKS` (`care.ts:22-39`) vs `SPECIES_CHORES.walk_guardian_dogs` (`species-husbandry.ts:213-219`), reachable through `perform_species_chore` (`tools/registry/species-husbandry.ts:71`).
- Supporting claims re-read: predation risk product `predation.ts:362-434`; assignment/install tool `tools/registry/predation.ts:23-171`; catalog row `animals.json:132-149`.

Not re-verifiable from source: economic magnitude of avoided predation, second-cycle durability, and any dispatcher path (no probe).

Grep/read queries used: `walk_guardian_dogs`, `guardianWalkReduction`, `registerPredation`, `predation: \{`, `HERD_CAPACITY_CAPS`, `defaultCullPriceCentsPerHead`, `CULL_PRODUCT_BY_SPECIES`, `assignGuardian`; direct reads of `predation.ts`, `species-husbandry.ts`, `livestock-constants.ts`, `livestock-breeding.ts`, `livestock-cohorts.ts`, `care.ts`, `calibrated-livestock.ts`, `registry-livestock-sales.ts`, `registry-livestock.ts`, `tools/registry/predation.ts`, `animals.json`.

Evidence-class summary: all enhancement claims source-verified; 0 committed-artifact, 0 runtime-probed, 0 historical.

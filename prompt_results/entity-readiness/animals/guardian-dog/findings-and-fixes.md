# Findings and fixes - guardian dog

No runtime probe was run.

| ID | Severity | One line |
|---|---|---|
| GD-F01 | Low | Prompt claims no housing-cap entry; source has the bounded `guardian_dog: 4` entry |
| GD-F02 | Low | Sale-attempt rejection code for a dog not verified |
| GD-F03 | Low | Dog age/lifecycle row not re-read this session |

## GD-F01 - Housing entry drift (Low)

- Where: `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`.
- Fix: update the prompt/notes; no code change (the cap is safe).
- Positive regression: a fifth dog is rejected by both species and housing caps.
- Negative regression: four dogs accepted.
- Re-verified: `HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP` (`livestock-constants.ts:16,64`) and `HERD_CAPACITY_CAPS.guardian_dog = WORKING_DOG_CAP` (`registry-livestock-sales.ts:1500-1509`); a fifth dog returns `WORKING_DOG_LIMIT_EXCEEDED` (`registry-livestock-sales.ts:1749-1761`). (source-verified)

## GD-F02 (Low, corrected) - Sale rejection

- Where: cull/sale module (unreadable in this session).
- Fix: verify a specific non-destructive code; if absent, add `WORKING_DOG_NOT_SALEABLE`.
- Positive regression: selling a dog returns a specific code and no cash.
- Negative regression: a saleable species is unaffected.
- Corrected: the sale is not rejected with a specific code. `CULL_PRODUCT_BY_SPECIES` has no dog row (`animal-enterprises.ts:148-156`) and the cull weight/price tables have no dog row (`livestock-breeding.ts:116-140`), so `defaultCullPriceCentsPerHead` returns 0 (`:148-166`) and `sellLivestock` settles `OK` at 0c/head, posts no cash or revenue (`registry-livestock.ts:2902-2916`), removes the head and writes off its book value. That is a non-destructive zero-price transfer, not a money mint, but it is also not the specific rejection the brief expects. (source-verified)
- Improved fix: add an explicit `WORKING_DOG_NOT_SALEABLE` (or `WORKING_DOG_TRANSFER_ONLY`) rejection before the generic live-head sale, or route dog removal through an explicit disposal/transfer action. Regression scenarios: (positive) selling a dog returns the specific code with no cash and no head change; (negative) a feedlot or dairy sale is unaffected; (guard) a dead dog still returns the deadstock code first.

## [INVALIDATED] GD-F03 - Lifecycle row (Low)

- Where: `livestock-cohorts.ts` (unreadable in this session).
- Fix: retry verification; no code change assumed.
- Positive regression: aged dog replacement decision priced at acquisition cost.
- Negative regression: healthy young dog stays prime.
- Reason: `SPECIES_LIFECYCLE_BASELINES.guardian_dog = { daysToMarket: 0, feedConversionRatio: 3, dailyMortalityRate: 0.0002, manureKgPerHeadPerDay: 0.5 }` (`calibrated-livestock.ts:87-92`); there is deliberately no growth-curve entry (`livestock-growth.ts:48-135`), and the general cull branch handles the species (`livestock-cohorts.ts:1690-1700`). No code change is needed. (source-verified)

## New findings (enhancement pass)

### NEW-01 - Guardian walk has no effect until the dog's own predation seam is registered (Medium)

- Where: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (`walk_guardian_dogs`, `:453-481`), `src/farmbench/engine/predation.ts#assignedGuardianReduction`/`#assignGuardian` (`:272-294`, `:304-345`), `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (`:2054-2108`).
- Why: a freshly bought dog herd has no `predation` record - `registerPredation` is the only writer (`predation.ts:232-262`) and purchase does not seed one. The walk chore stamps `predation.guardianWalkYearIndex/Day` only when that record already exists (`species-husbandry.ts:465-481`), and `guardianWalkReduction` reads only `herd.predation` (`:590-634`), so `assignGuardian` returns `GUARDIAN_WALK_STALE` (`predation.ts:327-329`). The documented chain ("buy it ... walk it ... then assign_guardian", `tools/registry/predation.ts:32`) and the yard-siting alert (`species-husbandry.ts:702-731`) never mention `manage_predation action=register` on the dog herd, so the walk silently has no protective effect. (source-verified)
- Fix: seed the predation seam for working animals at purchase (or have `walk_guardian_dogs` create it), and add `register` to the documented chain and the yard alert. Positive regression: buy -> walk -> assign works without a hidden step, and `predationRisk` falls. Negative regression: a dead or stale dog is still rejected. (runtime not re-probed)

### NEW-02 - `walk_guardian_dogs` is not a `CARE_TASK_SPECS` id (Low)

- Where: `src/farmbench/engine/care.ts#CARE_TASKS` (`:22-39`), `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` (`:213-219`).
- Why: the walk exists only as a species chore, so the care-task surface (`husbandry_task`, care projections and care-task records) cannot express it, even though it is a paid health chore. It is reachable through `perform_species_chore` (`tools/registry/species-husbandry.ts:71`), so the capability is not dead - the two task taxonomies simply disagree. (source-verified)
- Fix: add a `walk_guardian_dogs` care task (or a documented alias into the species-chore path) so care projections and the chore agree. Positive regression: the walk appears in both the care-task and species-chore surfaces with the same cost/health effect. Negative regression: the species-chore path and its 7-day interval are unchanged. (runtime not re-probed)

## Enhancement pass summary

- GD-F01: Confirmed (Low) - housing/species caps exist and are enforced.
- GD-F02: Corrected (Low) - sale settles OK at 0c/head; no specific rejection, no mint.
- GD-F03: Invalidated (Low) - calibrated baseline row exists; no growth curve by design.
- NEW-01: New (Medium) - walk needs the dog's own registered predation seam.
- NEW-02: New (Low) - walk chore is outside the care-task taxonomy.
- Runtime: not re-probed (no probe authorized).

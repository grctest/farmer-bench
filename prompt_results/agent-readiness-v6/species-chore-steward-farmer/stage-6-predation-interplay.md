# Stage 6 - Predation interplay

Does the separate `manage_predation` opt-in and `advancePredationNight` consume guardian-dog walks or predator controls only through persisted state, without a chore automatically registering or servicing predation?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/state | Engine | Persisted | Observation | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Opt-in | `manage_predation action=register` | `registerPredation` | `herd.predation` | status lists registered herds | `src/farmbench/engine/predation.ts#registerPredation` | source-verified |
| Controls | `manage_predation action=install` | `installPredatorControl` (priced; trap needs permit) | `predation.controls` | status | `#installPredatorControl` | source-verified |
| Guardian assign | `manage_predation action=assign_guardian` | `assignGuardian`: dog must be live, fit, freshly walked; max 4 herds | `guardianHerdIds` | status | `#assignGuardian` | source-verified |
| Walk | `perform_species_chore choreId=walk_guardian_dogs` | stamps `predation.guardianWalk*` on the dog and `speciesDetail` | see stage 4 | - | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` | source-verified |
| Risk | `manage_predation action=risk`, Night | `predationRisk`: controls reduction (legacy `guardian_dog` controls filtered) plus `assignedGuardianReduction` from `guardianWalkReduction` | reads state | band and protection effect | `src/farmbench/engine/predation.ts#predationRisk`, `#assignedGuardianReduction` | source-verified |
| Night | `advancePredationNight` | seeded kills/injuries -> death movements; guardian walk stamp cleared if a kill empties the dog herd | `herd.movements`, `predation.events` | predation alerts | `#advancePredationNight`, `src/farmbench/engine/species-husbandry.ts#withoutGuardianWalkStamp` | source-verified |
| No auto-service | - | the chore never registers predation, installs a control or assigns a guardian | - | - | `#performSpeciesChore` | source-verified |

## Assessment

The interplay is through persisted state only: a walk makes a dog assignable and raises its freshness-backed reduction; controls are separately installed and priced. The prior F1 claim that the walk writes a filtered `guardian_dog` control is **not reproducible** in current source. No finding at this stage.

# Stage 6 — Predation interplay

## Stage verdict

Partially functional. `manage_predation` opt-in and `advancePredationNight` are live with a Night caller, but `walk_guardian_dogs` only stamps a walk and +1 health; `predationRisk` reads `herd.predation.controls`, so a chore cannot change risk without a separate control action (source-verified; runtime not re-probed).

## Scope

Trace the separate `manage_predation` opt-in and `advancePredationNight`; verify guardian-dog walks or predator controls change risk only through persisted state, and do not assume a chore registers or services predation controls.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_predation` at `src/farmbench/tools/registry/predation.ts#predationToolEntries`; `perform_species_chore` at `species-husbandry.ts#speciesHusbandryToolEntries` (M/A/E). | source-verified |
| Provider schema / fallback / aliases | `manage_predation` fallback admits `action`, `herdId`, `controlId`, `permit`, `method`; chore tool admits `choreId`/`chore`, `herdId`. | source-verified |
| Dispatcher validation | `validateToolArgs`; invalid action/control returns a specific code. | source-verified |
| Handler | `managePredation` routes `register`/`install` to engine helpers; `performSpeciesChore walk_guardian_dogs` writes `lastGuardianWalkDay` and +1 health (:216-219,232). | source-verified |
| Engine mutation | `src/farmbench/engine/predation.ts#registerPredation` (:197), `#installPredatorControl` (:327), `#predationRisk` (:244-287), `#advancePredationNight` (:448); risk reads `herd.predation.controls` only. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` :558 calls `advancePredationNight`; species chore Night helper is dead (SC-01). | source-verified |
| Persisted state / invariants | `herd.predation` seam validated by `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState`; `speciesDetail` walk stamp separate. | source-verified |
| Observation | `predationAlerts`/`predationRiskView` via `observe-views.ts:1791`; `get_species_status` shows the walk stamp only. | source-verified |
| Ledger / NAV / scoring | Controls are priced; kill/injury events and disposal charges reach cash/herd value. | source-verified |

## Positive path

An agent registers predation, installs a permitted control and sees lower nightly risk; separately walks guardian dogs for the chore health bonus.

## Negative / guard path

A walk alone leaves `predationRisk` unchanged because no control record was installed; lethal trapping without a permit is gated by `installPredatorControl`.

## Citations

`src/farmbench/tools/registry/predation.ts#predationToolEntries`; `src/farmbench/engine/predation.ts#registerPredation`, `#predationRisk`, `#installPredatorControl`, `#advancePredationNight`, `#predationAlerts`; `src/farmbench/engine/species-husbandry.ts:216-219`; `src/farmbench/engine/labor-system.ts:558`.

## Stage findings

- **SC-02 — Medium:** document `walk_guardian_dogs` as health-only advisory or make the walk stamp feed `predationRisk` through a persisted control-efficacy field; as written the chore does not service predation controls.

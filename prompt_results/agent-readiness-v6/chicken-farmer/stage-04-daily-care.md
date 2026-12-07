# Stage 4: Daily care

Feeding, watering, collecting, species chores, husbandry and predation controls for a poultry flock.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | `manage_livestock`, `manage_water`, `perform_species_chore`, `husbandry_task`, `manage_predation` are documented groups; only predation/poultry symbols were re-checked here. |
| Reachable | Not fully verified | Phase gates, costs and capacity not re-traced end-to-end. |
| Executed | Partial | `advanceSpeciesChoresNight` decays litter and docks health; `collect_eggs` books accrued units and never mints them (`lat.md/livestock-systems.md:151-159`). |
| Effective | Partial | Care-ledger ages feed `engine/care.ts#careStatus`; floor-egg degradation feeds collection (`engine/poultry.ts#floorEggDegradationFor`). |
| Observable | Verified (doc) | Due-work alerts from `speciesChoreAlerts`; `FLOOR_EGG_DEGRADED` names `collect_eggs` (`lat.md/livestock-systems.md:167`). |
| Settled | Partial | Chores charge the labour account; not re-probed. |
| Repeatable | Verified | Chore claim is once per phase. |

## Trace

- Public tool/action: `manage_livestock feed|water|collect`, `manage_water`, `perform_species_chore check_brooder|manage_litter|collect_eggs`, `husbandry_task`, `manage_predation register|install|hygiene|status|dispose`.
- Registration/availability: tool groups named in the prompts and design docs; exact registry entries not all re-read.
- Handler: `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`, `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, `species-husbandry.ts#speciesHusbandryToolEntries`, `predation.ts#predationToolEntries`.
- Engine mutation: `engine/species-husbandry.ts#performSpeciesChore`, `engine/predation.ts#advancePredationNight`.
- Scheduler/Night caller: species chores and predation advance on Night; direct chores consume a phase allowance.
- Persisted state/invariants: care ledger, litter/brooder seams, `assertPredationState`.
- Observation/alert: `speciesChoreAlerts`, `predationAlerts`.
- Ledger/NAV: labour/cash postings on chores and controls.
- Source symbol: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`.
- Evidence class: committed-artifact (design docs) + source-verified for named symbols.

## Verdict

Partially functional at the evidence level available here. Chore and predation mechanics are documented as state-changing and Night-driven; this source-only pass did not re-trace every cost and rejection path.

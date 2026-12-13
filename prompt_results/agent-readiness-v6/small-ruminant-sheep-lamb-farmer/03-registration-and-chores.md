# Stage 3 - Registration and chores

Species detail registration and the sheep/guardian-dog chores are real, gated and paid, with per-tick duplicate guards and a Night pass for misses.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Register detail | `register_species_detail` (`herdId`) | `speciesHusbandryToolEntries` order 34.1 | Registry invoke | `registerSpeciesDetail` sets `speciesDetail.kind` | - | `WRONG_SPECIES` unless sheep/goat/doe/poultry/dog; `PRECONDITION_FAILED` when already registered | `get_species_status` | - | `src/farmbench/tools/registry/species-husbandry.ts:25`; `src/farmbench/engine/species-husbandry.ts#registerSpeciesDetail` | source-verified |
| Sheep chores | `perform_species_chore` (`hoof_check`, `parasite_check`) | Same tool, order 34.2 | Registry invoke | `performSpeciesChore`: species gate `small_ruminant`, cash gate, one claim per chore/phase tick, paid interval, health delta | - | `speciesDetail.lastChore*` persisted | `speciesChoreAlerts` due rows | Fee posted | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`, `#performSpeciesChore`, `#speciesChoreAlerts` | source-verified |
| Guardian-dog walk | `perform_species_chore` (`walk_guardian_dogs`) on a dog herd | Same | Same | `working_dog` gate; `guardianWalkReduction` prices predator-risk relief; stamp removed on expiry (`withoutGuardianWalkStamp`) | - | Walk stamp on the dog herd | Alerts | Fee posted | `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction`, `#withoutGuardianWalkStamp` | source-verified |
| Night misses | - | - | `advanceSpeciesChoresNight` | Decays litter, expires stale brooder readings, emits bounded missed-chore notices with health penalties | `labor-system.runNightDomainPasses` calls it in the fixed Night sequence | - | Missed-chore notices | - | `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified |
| Husbandry task | `husbandry_task` | `animalCareToolEntries` | Care handler | Records care, posts cost, applies health delta | - | `care.recentTasks` bounded to 20 | Care status | Cost posted | `src/farmbench/tools/registry/animal-care.ts:344` | source-verified |

## Walk decision

- Sheep and guardian-dog gates, exact chore ids, paid intervals, state
  effects, Night callers, due alerts and enabling-tool recovery: **present**
  (source-verified at the named symbols).
- Fully functional: **yes**.

# Stage 7 - Daily chores (best and worst)

**Status: Partially functional (source-verified).** The walk exists as a paid species chore that stamps the freshness the predation seam consumes, and yard repair/watering are paid chores. It is not a `CARE_TASK_SPECS` id - the brief's name is stale - and it requires opting into the species-detail seam first.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Walk chore published | `perform_species_chore choreId=walk_guardian_dogs` | `species-husbandry.ts#SPECIES_CHORES.walk_guardian_dogs` (working_dog, 800 c, 7-day interval, +1 health) | `speciesDetail`, `predation.guardianWalk*` | `speciesChoreAlerts` | labour/cash | source-verified |
| Walk stamps the predation seam | chore handler | `species-husbandry.ts#performSpeciesChore` (refuses head 0), writes `lastGuardianWalk*` and `predation.guardianWalk*` | `predation` stamp | n/a | deterrence freshness | source-verified |
| Walk binds capacity and charges once | chore handler | `performSpeciesChore` charge through the labour account; once-per-phase claim | `speciesDetail` | chore result | ledger | source-verified |
| Opt-in required | `register_species_detail` | `species-husbandry.ts#registerSpeciesDetail` species gate (dog -> working_dog), rejects a second registration | seam | status | none | source-verified |
| Yard repair / watering | `perform_species_chore repair_yard/water_yard` | 12,000 c / 400 c; rewrites `yardSiting`, water reserve, care stamp | `yardSiting`, `waterReserveL` | status | ledger | source-verified |
| Not a CARE_TASK_SPECS id | `husbandry_task` | `care.ts#CARE_TASK_SPECS` has no `walk_guardian_dogs` key | n/a | n/a | n/a | source-verified |
| Blocked chore recoverable | chore handler | dead dog -> `PRECONDITION_FAILED`; missing siting -> alert names `repair_yard`/`water_yard`/`assign_guardian` | n/a | `speciesChoreAlerts` | none | source-verified |

## Trace

After `register_species_detail`, the walk is a paid chore with a 7-day interval. It stamps both the species-detail record and the predation seam; `guardianWalkReduction` then returns up to 0.55 decaying to 0 over 30 days, scaled by head, health and yard siting. Yard repair and watering rewrite the siting triple. `assign_guardian` refuses a dog with a stale walk, so an unwalked dog cannot be assigned.

## Findings

- **GD-02 (Low, documentation):** `walk_guardian_dogs` is a `SPECIES_CHORES` id, not a `CARE_TASK_SPECS` id. The chore is implemented; the brief's symbol is wrong. Fix: correct the brief/`lat.md` reference; no code change.

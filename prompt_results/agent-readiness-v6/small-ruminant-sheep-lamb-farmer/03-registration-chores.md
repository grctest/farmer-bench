# 3 Registration & chores — Fully functional at source level (source-verified); 1 Low doc drift

| Tool | Evidence |
|---|---|
| `register_species_detail` (species-husbandry.ts registry :25, M/A/E) | `registerSpeciesDetail` (engine/species-husbandry.ts:795); free, repeat→PRECONDITION_FAILED; performing a chore also enables seam (`detail = herd.speciesDetail ?? {kind}` in performSpeciesChore:293) |
| `perform_species_chore` (:43) | operator gate `stockOperatorQualified` (routine-husbandry.ts:144; owner/empty exempt, hired needs stockperson specialty + rested) → OPERATOR_NOT_QUALIFIED+enablingTool manage_workforce; caller `skill` echoed ignoredArgs; unknown chore→UNKNOWN_TASK |
| Chores SPECIES_CHORES (:177) | hoof_check small_ruminant 1600c/60d/+2hp; parasite_check 1800c/45d/+3; walk_guardian_dogs working_dog 800c/7d; repair_yard 12000c/30d; water_yard 400c/1d; mortality_pickup any 1200c/7d. Species gate WRONG_SPECIES (:290); one claim per chore per phase tick (:296 PRECONDITION_FAILED); cash gate (:312) |
| Night | `advanceSpeciesChoresNight:928` called labor-system.ts:845 in runNightDomainPasses (owner-only :932 + hired :1425) — **F12-01 verified fixed** |
| `manage_livestock feed/water/minerals`, `husbandry_task` | registry-livestock handlers; copper-safe mineral (stage 2) |

Low: tool description (:48) lists walk_guardian_dogs but omits
repair_yard/water_yard which exist in SPECIES_CHORES — agents may not
discover them except via schema/alerts (F12-03).
Egg/litter chores are poultry-gated (WRONG_SPECIES for sheep) — correctly irrelevant.
Dog-walk attribution: chore stamps dog herd's own speciesDetail (kind
working_dog), predation assign_guardian then reads dog herd (stage 6).

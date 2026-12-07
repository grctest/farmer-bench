# Stage 7 - Daily management chores: best and worst

**Verdict: Fully functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Poultry chores | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`: `check_brooder` (7 d), `manage_litter` (14 d), `collect_eggs` (1 d), `mortality_pickup` (7 d) | source-verified |
| Care tasks | `src/farmbench/engine/care.ts#CARE_TASK_SPECS` includes bedding/water/facility tasks with costs and intervals | source-verified |
| Routine procedures | `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES` | source-verified |
| Night caller | `src/farmbench/engine/labor-system.ts` calls `advanceSpeciesChoresNight` in the Night pass | source-verified |
| Once-per-phase guard | `collect_eggs` chore is guarded once per phase (`species-husbandry.ts#performSpeciesChore`; documented in the prompt's resolved notes) | source-verified |
| Chore alerts | `speciesChoreAlerts` and `speciesChoreProjection` publish due work | source-verified |

## Trace

Agent calls the species-husbandry tool -> `performSpeciesChore` validates species/chore interval, charges the published cost, applies health delta and stamps `lastChore*` on the herd detail -> `advanceSpeciesChoresNight` ages intervals and raises alerts -> skip/blocked paths stay observable through `speciesChoreAlerts`.

## Findings

None new. A skipped chore does not silently grant the benefit: the interval is measured from the persisted stamp, and stale bedding is penalised at welfare (stage 2).

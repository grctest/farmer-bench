# Stage 7 - Daily management chores: best and worst

**Verdict: Fully functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Poultry chores | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`: `check_brooder` (7 d), `manage_litter` (14 d), `mortality_pickup` (7 d), `collect_eggs` (layer only in practice) | source-verified |
| Care tasks | `src/farmbench/engine/care.ts#CARE_TASK_SPECS` with bedding/water/facility intervals and costs | source-verified |
| Routine procedures | `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES` | source-verified |
| Night caller | `advanceSpeciesChoresNight` in the Night pass (`src/farmbench/engine/labor-system.ts`) | source-verified |
| Observability | `speciesChoreAlerts`, `speciesChoreProjection` (`species-husbandry.ts`) | source-verified |

## Findings

None new. A skipped chore does not grant its benefit: intervals are measured from persisted stamps and stale bedding is penalised in the tick.

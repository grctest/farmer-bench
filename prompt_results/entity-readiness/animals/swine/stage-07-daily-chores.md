# Stage 7 - Daily chores: best and worst

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Chores | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` (mortality pickup; swine-specific tasks via husbandry), `src/farmbench/engine/care.ts#CARE_TASK_SPECS` | source-verified |
| Night caller | `advanceSpeciesChoresNight` (`src/farmbench/engine/labor-system.ts`) | source-verified |
| Resource binding | chores charge published costs and stamp intervals on the herd | source-verified |
| Observability | `speciesChoreAlerts`, `speciesChoreProjection` | source-verified |

## Findings

None new. A chore's cost is charged once per interval from the persisted stamp, so it cannot be claimed twice or mint feed/animals.

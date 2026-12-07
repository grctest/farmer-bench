# Stage 7 - Daily management chores: best and worst

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Routine procedures | `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES` with `allowedSpecies` including `beef_cow_calf` (dehorn/castrate/tag) | source-verified |
| Care tasks | `src/farmbench/engine/care.ts#CARE_TASK_SPECS` (bedding, water, facility intervals/costs) | source-verified |
| Night caller | `advanceSpeciesChoresNight` in `src/farmbench/engine/labor-system.ts`; herd care in the tick | source-verified |
| Observability | `speciesChoreAlerts`, `speciesChoreProjection` | source-verified |

## Findings

None new. Chores are interval-gated from persisted stamps, so a skipped chore cannot silently grant the benefit.

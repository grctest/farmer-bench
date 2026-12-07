# Stage 7 - Daily chores: best and worst

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Milking | `manage_livestock action=collect product=milk` requires a parlor or robot, qualified milker, stalls, session accounting (`src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`) | source-verified |
| 2x vs 3x | milking frequency changes mastitis hazard (0.004 vs 0.008) and labour hours (`parlorMilkingHours`) | source-verified |
| Chores/care | `SPECIES_CHORES`, `CARE_TASK_SPECS`, `ROUTINE_PROCEDURES` | source-verified |
| Night caller | `advanceSpeciesChoresNight` in `labor-system.ts` | source-verified |
| Wage once | milker wage posted on the collect call from hours x wage | source-verified |

## Findings

None new. A blocked milking is queued (`milkingQueued`) and recoverable rather than paid and forgotten.

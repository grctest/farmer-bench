# Stage 7 - Daily chores: best and worst

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Species chores | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`: `hoof_check` (60 d), `parasite_check` (45 d), `mortality_pickup` (7 d) for small ruminants | source-verified |
| Routine procedures | `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES` (FAMACHA drench, scrapie tag aliases `famacha_score`/`scrapie_tag` in the livestock registry) | source-verified |
| Care tasks | `src/farmbench/engine/care.ts#CARE_TASK_SPECS` | source-verified |
| Night caller | `advanceSpeciesChoresNight` (`src/farmbench/engine/labor-system.ts`) | source-verified |
| Aliases | sheep aliases rewritten in `manageLivestock` and rejected for other species (`lat.md/tool-plumbing.md`) | source-verified |

## Findings

None new. A second drench cannot be claimed in the same interval because the chore interval is measured from the persisted stamp.

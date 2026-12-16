# Stage 7 - Daily management chores: best and worst

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `src/farmbench/engine/care.ts#CARE_TASK_SPECS` (15 tasks) and `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES` | source-verified | pass |
| Reachable | `register_species_detail` / `perform_species_chore` via `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` | source-verified | pass |
| Executed | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES.collect_eggs` books already-accrued units only; a per-phase claim guard exists | source-verified | pass |
| Effective | Chore hours post through `src/farmbench/engine/labor.ts#recordOperatorHoursWorked` inside the shared 1.5x daily shift cap | source-verified | pass |
| Observable | `speciesChoreAlerts` drives due work; `careStatus` publishes due feed/water/bedding/vet | source-verified | pass |
| Settled | Chore cost is charged once per claim (`careTaskClaimedThisTick`) | source-verified | pass |
| Repeatable | `MAX_CARE_TASK_RECORDS` bounds history at 20 per herd | source-verified | pass |

**Trace.** `perform_species_chore` -> `performSpeciesChore` -> labour debit + litter/egg/check stamp -> Night `advanceSpeciesChoresNight` (litter decay 2/night, brooder temperature expiry, missed-chore health penalties).

**Verdict.** Pass at source for chore exposure and claiming. Whether every chore binds a qualified worker (vs only charging labour) is not proven; see the apiary analogue HB-01 in `animals-09`.

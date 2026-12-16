# Stage 7 - Daily management chores

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `CARE_TASK_SPECS`; `ROUTINE_PROCEDURES` includes dehorn/castrate/tag with `allowedSpecies` including `beef_cow_calf` | source-verified | pass |
| Reachable | Routine procedures dispatch through `manage_livestock` | source-verified | pass |
| Executed | `applyRoutineProcedure` gates skill and cash, posts cost, rolls a complication on `husbandry.routine` | source-verified | pass |
| Effective | Records append bounded history; complications persist | source-verified | pass |
| Observable | `careStatus` publishes due tasks; `routineOperatorSkill` readout | source-verified | pass |
| Settled | One claim per tick (`careTaskClaimedThisTick`) | source-verified | pass |

**Verdict.** Partial: routines are distinct and priced; worker binding vs owner-only labour was not re-probed.

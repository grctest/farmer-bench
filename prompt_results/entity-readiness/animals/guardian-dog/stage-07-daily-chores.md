# Stage 7 - Daily chores

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `walk_guardian_dogs` is a `SPECIES_CHORES` id (800c / 7 days / +1 health) in `src/farmbench/engine/species-husbandry.ts` - **not** a `CARE_TASK_SPECS` id | source-verified | partial (brief drift GD-02) |
| Reachable | `register_species_detail` + `perform_species_chore` | source-verified | pass |
| Executed | Chore charges labour and refreshes a freshness stamp read by `guardianWalkReduction` | source-verified | pass |
| Effective | Walked dogs reduce predation; unwalked dogs decay to zero reduction | source-verified | pass |
| Observable | `speciesChoreAlerts`; hazard alerts | source-verified | pass |
| Settled | Once per phase claim | source-verified | pass |

**Verdict.** Partial only because the tool id lives in a different table than the brief states.

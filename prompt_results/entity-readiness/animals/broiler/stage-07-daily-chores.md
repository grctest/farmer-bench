# Stage 7 - Daily management chores

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `CARE_TASK_SPECS` (15 tasks) and `SPECIES_CHORES` (brooder check, litter, egg collection...) | source-verified | pass |
| Reachable | `register_species_detail` gates layer/broiler to `poultry` | source-verified | pass |
| Executed | `performSpeciesChore` charges labour and updates litter/check stamps; once per phase | source-verified | pass |
| Effective | Night litter decay (-2/night) and below-40% health dock; brooder outside 24-35 C costs a health point | source-verified | pass |
| Observable | `speciesChoreAlerts`; missed-chore notices | source-verified | pass |
| Settled | Claim guards (`careTaskClaimedThisTick`) prevent double pay | source-verified | pass |

**Verdict.** Partial-to-pass: chores are real and bounded. Whether every chore binds a *qualified* worker (not just charges labour) is unproven; see `findings-and-fixes.md` B-F4.

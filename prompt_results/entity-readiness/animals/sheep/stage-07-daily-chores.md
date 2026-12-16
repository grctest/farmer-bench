# Stage 7 - Daily management chores

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `CARE_TASK_SPECS`; `ROUTINE_PROCEDURES`; `SPECIES_CHORES` (hoof, parasite check) | source-verified | pass |
| Reachable | `register_species_detail` gates sheep to small ruminant | source-verified | pass |
| Executed | `performSpeciesChore` charges labour and updates stamps | source-verified | pass |
| Effective | Chore health deltas (+2 hoof, +3 parasite) | source-verified | pass |
| Observable | `speciesChoreAlerts`, `careStatus` | source-verified | pass |
| Settled | Once per phase | source-verified | pass |

**Verdict.** Partial.

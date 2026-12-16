# Stage 7 - Daily management chores

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `CARE_TASK_SPECS`; `ROUTINE_PROCEDURES` | source-verified | pass |
| Reachable | Through `manage_livestock` | source-verified | pass |
| Executed | `applyRoutineProcedure` posts cost and rolls a complication | source-verified | pass |
| Effective | `penConditionGainFactor` consumes pen state at Night | source-verified | pass |
| Observable | `careStatus`, `speciesChoreAlerts` | source-verified | pass |
| Settled | Once-per-tick claims | source-verified | pass |

**Verdict.** Partial.

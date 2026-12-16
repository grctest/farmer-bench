# Stage 7 - Daily chores

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | Ten direct-charge actions in `src/farmbench/tools/livestock/registry-livestock-bees.ts#DIRECT_CHARGE_CHORE_ACTIONS` | source-verified | pass |
| Reachable | `withApiaryChoreCount` records `choreCount` against `APIARY_CHORE_PHASE_CAP` (8) | source-verified | pass |
| Executed | Chores charge labour; `beeChoreWorkerAvailable` lets a fit owner cover when no hand is available | source-verified | pass |
| Effective | Chore effects mutate colony state | source-verified | pass |
| Observable | `choreCapacityBound` visible in state | source-verified | pass |
| Settled | No scheduler work order is created; the charge is direct | source-verified | pass |

**Verdict.** Partial: HB-01 is open - chores charge labour without binding a qualified worker (the owner-availability helper is a check, not a dispatch binding).

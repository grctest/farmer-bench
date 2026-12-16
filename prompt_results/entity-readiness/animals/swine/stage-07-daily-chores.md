# Stage 7 - Daily chores

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `CARE_TASK_SPECS` (feed, water, clean, vet...) | source-verified | pass |
| Reachable | Through the animal-care/livestock tools | source-verified | pass |
| Executed | Care tasks mutate herd/housing state and post wages | source-verified | pass |
| Effective | Once per tick claims | source-verified | pass |
| Observable | `careStatus` | source-verified | pass |
| Settled | `MAX_CARE_TASK_RECORDS` bounds history | source-verified | pass |

**Verdict.** Partial: chore list is real; whether every chore binds a qualified worker is unproven.

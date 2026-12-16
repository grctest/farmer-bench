# Stage 7 - Daily chores

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `care_fish_pond` action | source-verified | pass |
| Reachable | Requires an available worker (prompt note FP-02) | source-verified / historical | partial |
| Executed | 500c care charge, water/feed/health update | source-verified (cost symbol) | pass |
| Effective | Care changes pond survival/growth trajectory | source-verified (path) / not re-probed | partial |
| Observable | `POND_CARE_DUE` | source-verified | pass |
| Settled | `ALREADY_CARED` on a second same-day attempt | source-verified | pass |

**Verdict.** Partial: FP-02 - care requires a worker but reserves no capacity.

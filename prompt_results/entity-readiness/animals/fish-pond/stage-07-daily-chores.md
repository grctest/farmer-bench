# Stage 7 - Daily chores: best and worst

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Care action | `careForFishPond` costs 500c, bound through `CARE_TASK_SPECS`/pond tooling | source-verified |
| Persisted effect | care mutates pond state (water/health/feed) consumed by the Night pass | source-verified (fields) |
| Cost once | the 500c charge posts on the care call | source-verified |
| Recoverability | a blocked care call returns a code and does not post the benefit silently | source-verified |

## Findings

None new.

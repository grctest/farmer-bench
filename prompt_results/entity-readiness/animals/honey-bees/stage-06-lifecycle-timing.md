# Stage 6 - Lifecycle and seasonal timing

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `split`, `establish`, `requeen` actions | source-verified | pass |
| Reachable | `src/farmbench/engine/apiary-gates.ts#splitGate` is the single timing authority | source-verified | pass |
| Executed | Split recovery defaults to 25 days; forage-dearth grace 28 ticks | source-verified | pass |
| Effective | Too-early split fails the season-room and stores gates; too-late misses nectar flow | source-verified (gates) | pass |
| Observable | `deriveSplitReady`, `deriveWinterRisk` | source-verified | pass |
| Repeatable | A full establish -> treat -> harvest -> winter -> split cycle fits 365 days (nectar days 60-240) | source-verified (arithmetic) | pass |

**Verdict.** Partial: the gates are real; the seasonal yield outcome is unproven.

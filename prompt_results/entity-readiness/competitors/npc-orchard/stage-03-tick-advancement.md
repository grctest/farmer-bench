# Stage 3 - Tick advancement

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `advanceCompetitorArenaState` | source-verified | pass |
| Reachable | Called by the canonical competitor system at run open and each tick | source-verified (doc) | pass |
| Executed | Deterministic per arena + completed clock; no-op when re-run on the same clock | source-verified | pass |
| Effective | Daily return 3 bps for balanced from `DAILY_RETURN_BPS` | source-verified | pass |
| Observable | Summary rows | source-verified | pass |
| Settled | No duplicate booking on replay | source-verified | pass |

**Verdict.** Pass.

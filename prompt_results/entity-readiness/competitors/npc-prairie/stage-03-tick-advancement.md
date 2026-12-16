# Stage 3 - Tick advancement

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `advanceCompetitorArenaState` | source-verified | pass |
| Reachable | Canonical competitor system | source-verified (doc) | pass |
| Executed | Idempotent on the same clock | source-verified | pass |
| Effective | 5 bps/day aggressive from `DAILY_RETURN_BPS`; NAV floored at 0 | source-verified | pass |
| Observable | Summary | source-verified | pass |
| Settled | No duplicate bookings | source-verified | pass |

**Verdict.** Pass.

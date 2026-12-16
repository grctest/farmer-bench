# Stage 2 - Live arena

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `createCompetitorArenaState` in `competitor-arena.ts` | source-verified | pass |
| Reachable | Arena is installed at run open (facade/system wiring) | source-verified (doc + symbol) | pass |
| Executed | `advanceCompetitorArenaState` is idempotent for a given arena + completed clock; runs on the tick, not on a read | source-verified | pass |
| Effective | Daily returns from `DAILY_RETURN_BPS` (2/3/5 bps conservative/balanced/aggressive), price strength clamped [-100,100], NAV floored at 0 | source-verified | pass |
| Observable | `competitorArenaSummary` reads arena state | source-verified | pass |
| Settled | No competitor reads farm state or another competitor's hidden information | source-verified (doc) | pass |

**Verdict.** Pass.

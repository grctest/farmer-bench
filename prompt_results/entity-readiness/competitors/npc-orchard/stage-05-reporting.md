# Stage 5 - Reporting

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `relativeNavRanking` | source-verified | pass |
| Reachable | Called by `get_competitors` | source-verified | pass |
| Executed | Ranks the farm beside NPCs | source-verified | pass |
| Effective | Never mixed into the official leaderboard (`ranked: false` discipline) | source-verified | pass |
| Observable | Lists ids beating the farm | source-verified | pass |
| Settled | No hidden reservation prices exposed | source-verified | pass |

**Verdict.** Partial: the relative-NAV context is correctly unofficial; exact rows were not re-probed.

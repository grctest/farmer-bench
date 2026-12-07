# Stage 6 — Report wiring

Do `buildSeasonLeaderboard` / `writeSeasonReport` consult drift, rerun, or
replacement rules?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Leaderboard checks drift? | No | `src/farmbench/season/reports.ts:126-147` |
| Leaderboard checks errata/rerun? | No | `src/farmbench/season/reports.ts:126-147` |
| Leaderboard checks replacement policy? | No | `src/farmbench/season/reports.ts:126-147` |
| `writeSeasonReport` blocks on validity? | Yes, but only the supplied `ValidityReleaseReport` | `src/farmbench/season/reports.ts:316-335` |
| Does it check adapter drift? | No | `src/farmbench/season/reports.ts:316-343` |

## Trace

- Tool/schema: `AttemptManifest[]` → `Leaderboard`, `SeasonReport`.
- Registration/availability: public season facet.
- Handler: `buildSeasonLeaderboard` (`reports.ts:126`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: ranks by median NAV; excludes non-rankable.
- Observation/alert: leaderboard rows.
- Ledger/NAV: NAV-based ranking.
- Source symbol: `src/farmbench/season/reports.ts#buildSeasonLeaderboard`.
- Evidence class: source-verified.

Verdict: **Not functional** for drift/rerun/replacement: the report path is
blind to them. See F16-2.

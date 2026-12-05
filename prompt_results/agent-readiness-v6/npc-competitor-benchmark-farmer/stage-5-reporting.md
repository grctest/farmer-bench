# Stage 5 — Reporting

Claim class: source-verified.

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `get_competitors` returns `relativeNavRows` (`advanced-systems.ts:2469-2472,2503`) |
| Reachable | Pass | Handler adapters `state.competitors` rows to runner `CompetitorFarm` incl. catalog behaviour (`:2417-2440`); farm NAV via `computeNav(state).total` |
| Executed | Pass | `relativeNavRanking` (`runner/competitors.ts:276-310`): farm row explicit, exact-tie shared rank, `relativeToFarmPct` |
| Effective | Pass with caveat | Rank is absolute NAV: catalog openings 52M–780M cents (`competitors.json`) vs farm opening — scale, not performance. NPC tick growth ~20–34 bps/day (source-derived, stage-2) widens Prairie/Hansen lead mechanically |
| Observable/recoverable | Partial | Rank only in `get_competitors`; default observation shows slots + `npcContractorCapacityPct` but no rank, no enabling alert when overtaken. `relativeNavEvidence` (`validity/competitors.ts:33-51`) has **zero callers in src** (grep) — validity-lane reporting is dead code, not a live loop |
| Settled/durable | Pass | Rows derived from persisted arena each call; official board `buildLeaderboard` (`runner/results.ts:1088ff`) consumes only validated `RunResultRecord`s — NPC rows cannot enter it (grep: no competitor reference in results.ts path) |
| Repeatable/economical | Pass | Fresh run reseeds arena; second season cannot inherit NPC rows from prior run record |

## Trace

`computeNav` (farm, holding basis) + arena adapter → `relativeNavRanking` → tool result data (bounded by dispatcher) → no ledger/NAV mutation, no fairness-evidence writer (V-gates in `validity/gates.ts` do not call `relativeNavEvidence`). Hidden-state leakage check: rows expose only arena fields already public via `publicCompetitorRows` (`competitor-arena.ts:181-185`); no farm seed/flow fields (source-verified by inspection of row shape).

# Stage 5 — Reporting

Relative rank is supposed to be disclosed beside the farm and kept out of the official board and fairness evidence.

Verdict: **Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | Arena summary and relative NAV rows in the status tool (`src/farmbench/tools/registry/advanced-systems.ts:2485-2488`). | source-verified |
| Executed | `relativeNavRanking(computeNav(state).total, arena)` includes the farm explicitly (`src/farmbench/runner/competitors.ts:276-289`). | source-verified |
| Separated | Competitors are flagged `isFarm` and reported beside the farm; the official score is `scoreFarmRun`/`computeDetailedNav`, which does not consume the arena (`src/farmbench/engine/scoring.ts:1028,1647`). | source-verified |
| No hidden-state leak | Competitors never read agent seed/private archives (`runner/competitors.ts:1-9`); summary exposes only public aggregates (`competitor-arena.ts:193-...`). | source-verified |
| Fairness evidence | `src/farmbench/validity/competitors.ts` is the separate validity path, not the leaderboard. | source-verified |

## Trace

- Tool/action: `get_competitor_status`-style read (`advanced-systems.ts:2420-...`).
- Observation: summary + relative rank.
- Ledger/NAV: farm NAV from `computeNav`; NPC NAV separate.
- Source symbols: `runner/competitors.ts#relativeNavRanking`, `competitor-arena.ts#competitorArenaSummary`.
- Evidence class: source-verified.

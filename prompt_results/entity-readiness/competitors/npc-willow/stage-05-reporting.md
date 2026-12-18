# Stage 5 - Reporting

Entity: `npc-willow` (Willow Creek Apiary). Fixed configuration: seed `1`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks. Evidence basis: source-first read; nothing here is `runtime-probed`.

**Question.** `relativeNavRanking` includes it beside the farm without entering the official leaderboard or revealing hidden prices.

## Evidence matrix

| Gate / claim | Exact symbol or path | Class | Verdict |
|---|---|---|---|
| Relative-NAV rows include every arena row and the farm | `src/farmbench/runner/competitors.ts#relativeNavRanking` lines 273-307 | source-verified | pass |
| Rows are published to the agent | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` lines 3007-3010, `relativeNavRows` at 3041 | source-verified | pass |
| Farm row is explicit, never merged | `relativeNavRanking` lines 281-288 (`isFarm: true`) | source-verified | pass |
| Exact NAV ties share a rank | lines 289-295 | source-verified | pass |
| No entry into the official leaderboard | `src/farmbench/season/reports.ts#BoardSource` lines 114-120; `joinBoardViews` lines 182-204; production tags only `official` at lines 362-368 | source-verified | pass |
| UI labels the comparison unofficial | `src/_astro/src/game/competitor-plan.ts#UNOFFICIAL_NAV_NOTE` lines 77-78, `relativeNav` lines 93-122 | committed-artifact | pass (UI only) |
| Tool payload itself is labelled unofficial | `relativeNavRows` rows carry only `rank/id/name/navCents/relativeToFarmPct/isFarm` | source-verified | **fail** |
| No seed or hidden price is leaked | `competitorsTool` lines 3030-3068 spread the summary and copied rows; no `arena.seed`; `publicCompetitorRows` lines 185-192 | source-verified | pass |
| Band is disclosed | row exposes `standing` (a number), no band field anywhere | source-verified | **fail** (partial) |
| Scored NAV is observable | `get_nav_breakdown` (`src/farmbench/tools/registry/observability.ts` lines 1447-1519) reads `computeDetailedNav`/`forcedLiquidationBreakdown`; the adjustment lives only in `scoreFarmRun` (`scoring.ts` lines 1250-1366) | source-verified | **fail** |
| Validity evidence helper is live | `src/farmbench/validity/competitors.ts#relativeNavEvidence` lines 33-51 has no production caller | source-verified | **fail** |

## Complete trace

1. **Rows.** `get_competitors` builds a runner `CompetitorArena` from `state.competitors` rows (behaviour resolved from the catalog), calls `relativeNavRanking(computeNav(state).total, arena)`, and returns `relativeNavRows` beside the arena summary, copied competitor rows, shared capacity and shared-market clearing (advanced-systems lines 2947-3068).
2. **Ranking.** `relativeNavRanking` builds `[{id:'farm', isFarm:true}, ...arena.competitors]`, sorts descending by NAV with no tie-break, assigns competition ranks, and computes `relativeToFarmPct = round((row.nav - farmNav)/abs(farmNav)*10,000)/100` (lines 273-307). The NPC NAVs are large (seed-1 `npc-willow` about 50,976,718 cents; the other rows declare starting NAVs of 165,000,000-780,000,000 cents, derived in stage 2) against 10,000,000 cents of starting cash, so the relative board is NPC-dominated; the farm's exact opening NAV and rank were not re-probed.
3. **Board separation.** `BoardSource` is `official | neighbour`; `tagBoardRows` and `joinBoardViews` refuse a mixed view (`MIXED_BOARD_SOURCES`) (reports lines 114-204). The season report tags both of its boards `official` (lines 362-368). No production code builds a `neighbour` BoardView, so there is nothing to mix - and also no server-side representation of the relative-NAV rows as a board.
4. **UI.** The Astro competitor board maps neighbour/competitor entity records and always appends `UNOFFICIAL_NAV_NOTE` to its relative rows; `ownerCapacityAttribution` flags the pooled-vs-declared oversubscription (competitor-plan lines 77-122, 236-268).
5. **Validity.** `relativeNavEvidence` wraps the same ranking, throws if the farm row is missing, and lists competitors beating the farm (validity/competitors lines 33-51). It is exported but has no production caller; `lat.md/validity-evidence.md` describes it as evidence.
6. **NAV.** The farm NAV used for the ranking is `computeNav(state).total` (unadjusted). The score's NAV is `computeNav(...) + npcCapacityNavAdjustmentCents(...)` (a constant -20 bps while the arena is present). `get_nav_breakdown` publishes only the unadjusted fold, so the agent cannot reconcile its observed NAV with its scored NAV.

## Verdict

**Partial.** The relative ranking is present, includes `npc-willow`, is farm-explicit and never touches the official leaderboard. It is not self-labelling as unofficial, the band is only a raw standing number, and the NAV that is actually scored carries an adjustment that no published readout shows.

## Findings

- **NW-09 (Medium)** - the scored NAV adjustment is a constant applied at both ends and both bases, shrinking profit by 0.2% instead of charging occupancy, and is absent from `get_nav_breakdown` and from `lat.md/scoring.md`.
- **NW-13 (Low)** - `relativeNavEvidence` has no production caller and `relativeNavRows` carry no `unofficial`/`ranked:false` tag; only the web client adds the note.
- **NW-16 (Low)** - `behaviour` and a named standing band are not published, so the agent cannot attribute `npc-willow`'s NAV drift.

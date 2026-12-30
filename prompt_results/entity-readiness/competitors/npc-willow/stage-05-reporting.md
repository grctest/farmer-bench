# Stage 5 — Reporting

## Scope

`relativeNavRanking` includes it beside the farm without entering the official leaderboard or
revealing hidden prices.

## Status

**Partially functional.** Relative rank is live and isolated from the official leaderboard; the
declared annual NAV band is never published, and the arena NAV adjustment is applied to the opening
mark in tools but not in `scoreFarmRun`.

## Evidence matrix

| Gate | Result | Symbol / evidence | Class |
|---|---|---|---|
| `relativeNavRanking` includes the farm + all four NPC rows | pass | `runner/competitors.ts:284–321`; `get_competitors` publishes `relativeNavRows` (`advanced-systems.ts:3156`, `:3175`) | source-verified |
| Ranking is not in the official leaderboard | pass | only tool data; `buildLeaderboard` (`runner/results.ts`) reads run result records, not the arena; no arena row is passed to it | source-verified |
| Typed board separation | partial | `BoardSource` includes `'neighbour'` (`season/reports.ts:121`), but `tagBoardRows(..., 'neighbour')` has no production caller; only `'official'` and `'audit'` are produced (`:370–371`) | source-verified (F-08) |
| No hidden sale prices disclosed | pass | rows are `{rank, id, name, navCents, relativeToFarmPct, isFarm}` only (`:271–278`); competitor `navCents` is the intended relative-NAV basis | source-verified |
| Farm NAV adjustment applied once | pass | `computeNav(state).total` is raw; `relativeNavRanking` adds `npcCapacityNavAdjustmentForArena` (`:292–293`). `navFor` also applies it once (`state/nav.ts:38`) | source-verified |
| Band disclosed | **fail** | `NPC_ANNUAL_NAV_RETURN_BAND_BPS` (`competitor-arena.ts:118`) is exported but no production consumer; it is not in the `get_competitors` payload | source-verified (F-02) |
| Opening vs terminal adjustment consistent | **fail** | `scoreFarmRun` sets `openingAdjustment = 0` (`scoring.ts:1436`), while `navFor` (`state/nav.ts:38`) and `get_nav_breakdown` (`observability.ts:1616`) apply the adjustment to the opening state too | source-verified (F-05) |
| Validity evidence helper | pass (test-only) | `relativeNavEvidence` (`validity/competitors.ts:33`) ranks and lists ids beating the farm; exercised only by `tests/unit/runner/drivers-scenarios-competitors.test.ts`; never feeds a score | source-verified + committed-artifact |

## Complete trace

1. `get_competitors` builds a cast `CompetitorArena` from `state.competitors` plus the catalog
   `behaviour` (`advanced-systems.ts:3074–3101`).
2. `relativeNavRanking(computeNav(state).total, arena)` builds `farm` + four competitor rows, sorts
   by NAV descending, assigns dense ranks (ties share a rank), and computes
   `relativeToFarmPct = round((row.navCents − adjustedFarmNav) / |adjustedFarmNav| × 10000) / 100`.
3. `adjustedFarmNav = farmNavCents + npcCapacityNavAdjustmentForArena(arena, farmNavCents)`, where
   the arena adjustment is `−round(nav × round(occupancy × 20) / 10000)`; at the opening state
   occupancy is 0.80 so the farm row is −16 bps.
4. The rows are returned in `data.relativeNavRows`; they are never written to a result record, a
   leaderboard, or the archive.
5. Observation exposes the arena separately (elevator `bookedUnitsByOwner`, aggregate
   `npcContractorCapacityPct`).

## Defects

- **F-02 Medium** — the annual return band is never disclosed on the public readout.
- **F-05 Low** — opening NAV from tools differs from the scored opening NAV by the arena adjustment.
- **F-08 Low** — the `'neighbour'` board-source guard has no producer.

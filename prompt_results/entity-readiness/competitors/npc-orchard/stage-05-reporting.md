# Stage 5 — Reporting

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

Scope: `relativeNavRanking` places the competitor beside the farm without mixing it into the official leaderboard or revealing hidden reservations.

## Evidence configuration

- Seed (for any follow-up): `orchard-audit-2026`
- Ruleset: `realism_v1`
- Opening scenario: `createRun({ seed: 'orchard-audit-2026' })`, standard opening catalog
- Horizon: 365 days / 1,460 ticks
- Runtime probe: not run

## Pass/fail gates

| Gate | Requirement | Current evidence | Result |
|---|---|---|---|
| Relative presentation | Farm and NPC rows appear together with rank and relative percentage | `relativeNavRanking` builds a farm row plus one copied row per NPC, sorts descending and assigns shared ranks on ties. `get_competitors` returns `relativeNavRows`. `source-verified` | Pass |
| Official-board separation | No NPC row enters the official leaderboard | `buildLeaderboard` consumes only `RunResultRecord`s; `season/reports.ts#tagBoardRows` and `#joinBoardViews` enforce `official` / `neighbour` / `audit` separation and refuse mixed views. No code path feeds competitor rows into `buildLeaderboard`. `source-verified` | Pass |
| Hidden-state disclosure | The competitor report does not expose hidden private reservations or secret seeds | `get_competitors` does not expose the arena seed or raw scheduled rows; it returns competitor rows, shared capacity, a read-only clearing projection, and relative rows. Shared elevator occupancy is intentionally published through `get_elevator_slots`, not the relative-NAV row. `source-verified` | Pass |
| One NAV basis | Relative rows use the same arena occupancy-adjusted NAV as scoring and `get_nav_breakdown` | `relativeNavRanking` attempts the adjustment, but the live `competitorsTool` passes a `CompetitorArena` object with no `elevatorSlots`; `npcCapacityOccupancyRatio` therefore returns 0 and the adjustment is never applied. `source-verified` | Fail (NO-11) |
| No double adjustment | Applying the relative-row adjustment cannot double-count the state score adjustment | `get_competitors` passes raw `computeNav(state).total`, not `navFor`, so a fixed path would avoid double adjustment if it receives elevator slots. The current path has the opposite defect: it applies none. `source-verified` | Partial |

## Complete trace

| Public tool / action | Catalog row | Handler | Engine mutation | Observation | Ledger / NAV effect | Exact source symbol(s) | Evidence class |
|---|---|---|---|---|---|---|---|
| `get_competitors` (relative rows) | `npc-orchard` plus the three other catalog rows | `competitorsTool` builds a runner `CompetitorArena`, calls `relativeNavRanking(computeNav(state).total, arena)` and returns `relativeNavRows` | Read-only | Rows show `rank`, `id`, `name`, `navCents`, `relativeToFarmPct`, `isFarm`; `npc-orchard` is represented separately from the farm | Intended: compare farm NAV with NPC NAV; actual: farm NAV is raw `computeNav` and misses the NPC occupancy write-down for this relative view (NO-11) | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` (lines 3071-3175), `src/farmbench/runner/competitors.ts#relativeNavRanking` (lines 284-321), `src/farmbench/engine/competitor-arena.ts#npcCapacityNavAdjustmentForArena` (lines 48-57) | `source-verified` |
| `get_nav_breakdown` | Same arena can supply occupancy | `get_nav_breakdown` calls `withNpcCapacityAdjustmentForState` for detailed and forced NAV | Read-only | Reports an explicit `npcCapacityAdjustmentCents` bucket when occupied | Adds the same occupancy penalty to the reported NAV (and the state score adds it at settlement) | `src/farmbench/tools/registry/observability.ts` lines 1613-1620, `src/farmbench/engine/scoring.ts#withNpcCapacityAdjustmentForState` (lines 1387-1395), `src/farmbench/engine/scoring.ts#scoreFarmRun` (lines 1434-1458) | `source-verified` |
| Official season board | No NPC catalog row is admitted | `manifestsToResultRecords` → `buildLeaderboard` | None | Official rows are provider/model attempts only; `boards` are tagged `official` / `audit`, and `joinBoardViews` refuses mixed sources | No NPC NAV effect on official score or ranking | `src/farmbench/season/reports.ts#tagBoardRows` (lines 147-164), `#assertSingleBoardSource` (lines 171-181), `#joinBoardViews` (lines 188-205), `src/farmbench/runner/results.ts#buildLeaderboard` (line 1212 onward) | `source-verified` |
| Validity view | No NPC row | `relativeNavEvidence` wraps `relativeNavRanking` for validation evidence | Read-only | Returns farm rank, count, beating competitors and rows | Does not mutate scores | `src/farmbench/validity/competitors.ts#relativeNavEvidence` (lines 33-50) | `source-verified` |

## Why the relative NAV is inconsistent

`relativeNavRanking` contains:

- `adjustedFarmNav = farmNavCents + npcCapacityNavAdjustmentForArena(arena, farmNavCents)`.

That adjustment is only nonzero when `arena.elevatorSlots` has capacity and bookings. The runner `CompetitorArena` interface (`src/farmbench/runner/competitors.ts:42-50`) has no `elevatorSlots` field, and `competitorsTool` constructs an arena from competitor rows only (`advanced-systems.ts:3079-3102`). As a result, `npcCapacityOccupancyRatio` sees `undefined` and returns 0. The relative row therefore displays the raw `computeNav(state).total`, while `navFor`, `get_nav_breakdown` and `scoreFarmRun` add an occupancy bucket. This is a reporting defect, not a proof that the official board is contaminated.

## Result

The relative view is correctly isolated from the official leaderboard and does not disclose the raw seed. It is **partially functional** because the one intended occupancy adjustment in the relative path is dead in the live handler, so the API can show two different NAVs for the same arena state (NO-11).


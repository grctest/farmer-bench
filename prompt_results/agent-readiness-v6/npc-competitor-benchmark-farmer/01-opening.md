# Stage 1 — Opening

**Question.** Do `competitorOpeningEconomics` and `competitorBookedUnits` seed every
competitor once from the catalog and the shared seed, with a live arena at run open
and no shadow actor?

**Verdict: FULLY FUNCTIONAL (all applicable gates pass).**

## Evidence matrix

| Gate | Status | Evidence | Class |
| --- | --- | --- | --- |
| Exposed — definitions/readouts visible, no shadow actor | **Pass** | `competitor-arena.ts#publicCompetitorRows` (185–192) copies rows; `advanced-systems.ts#competitorsTool` (2937–3071) is registered as `get_competitors` (`phase:'*'`, `readOnly:true`, domain `competitors`) and publishes `competitors`; `foundation.ts` tool entries `get_shared_market` (211–240), `get_elevator_slots` (241–248) have no `available`/`prerequisite` predicate. The runner helper `runner/competitors.ts#createCompetitorArena`/`#advanceCompetitorArena` has **no live caller** (grep: definitions and re-exports only), so there is no second shadow simulation. | source-verified |
| Reachable — arena created at run open from catalog + shared seed | **Pass** | `engine/facade.ts#createRun` (197–205): `if (catalog.competitors !== undefined) state = { ...state, competitors: createCompetitorArenaState(catalog.competitors, options.seed) }`. Catalog has four definitions (35/20/55/10 % contractor capacity) in `catalog/data/competitors/competitors.json`. | source-verified / committed-artifact (catalog) |
| Executed — seeded once | **Pass** | `createCompetitorArenaState` (153–169) maps `catalog.competitors` through `competitorState` (81–101), which calls `competitorOpeningEconomics` once per definition; `elevatorSlots(catalog, 0, 1)` builds the opening 7-day window. | source-verified |
| Effective — opening economics match published rule | **Pass** | `competitorOpeningEconomics` (57–79): NAV = `max(0, round(starting_nav_cents × (1 + noise × 0.02)))`, standing = `round(50 + noise × 5)`, cash = 12 % (aggressive) / 22 % NAV, `noise = competitorJitter(\`${seed}:${id}\`)` from canonical hash. Matches `lat.md/events-markets.md#Supply shocks and competitors` line 45. | source-verified |
| Observable / recoverable / settled / repeatable | **Pass (scoped to opening)** | Arena is part of `FarmState` (`state/types.ts:524`, typed in `advanced-systems-state.ts#CompetitorArenaState` 192–199); invariants `invariants-advanced-systems.ts#assertCompetitors` (710–747, called at 314) hold. A fresh `createRun` rebuilds the arena from catalog + seed (repeatable), and no NPC row is inserted into any result/leaderboard record (see `05-reporting.md`). | source-verified |

## Complete operational trace

| Element | Detail | Class |
| --- | --- | --- |
| Public tool / action | `get_competitors` (read-only status), `get_shared_market`, `get_elevator_slots`. No write tool creates the arena; it is created by run open. | source-verified |
| Exact schema / registration / availability | `advanced-systems.ts#competitorsTool` (2937–2947) declares `name:'get_competitors'`, `domain:'competitors'`, `action:'get_status'`, `phase:'*'`, `readOnly:true`, no declared `inputSchema` → fallback schema from `tools/input-schema-fallbacks.json` (`get_competitors` generic key set) canonicalised by `tools/registry.ts#TOOL_REGISTRY` (844–905). `foundation.ts:211–240` declares `get_shared_market` with an explicit `service`/`contractor_service`/`contractorService` enum schema over `PUBLISHED_CONTRACTOR_SERVICES`. `foundation.ts:241–248` declares `get_elevator_slots` with no declared schema. All three are agent-admitted (`registry.ts#isAgentAdmitted` 962–964) and phase-`*` (`TOOLS_BY_PHASE` 983–999); none is gated by a `competitors` prerequisite. | source-verified |
| Handler | `advanced-systems.ts:2947–3070` reconstructs a `CompetitorArena` (2955–2978) from persisted `state.competitors` and catalog behaviours, then calls `shareArenaCapacity` (2979), `competitorArenaSummary` (2984), `clearSharedMarket` (3001) and `relativeNavRanking` (3007). `foundation.ts#sharedMarketReport` (915–1012), `#elevatorSlotReport` (1015–1034), dispatched at 1234–1269. | source-verified |
| Engine mutation | None at opening beyond the immutable `state.competitors` assignment in `facade.ts#createRun` (197–205). `competitorState` is pure. | source-verified |
| Scheduler / Night caller | N/A at opening. The first tick is `endPhase` (see `02-tick.md`). | source-verified |
| Persisted state & invariants | `CompetitorArenaState` (competitors, sharedMarketId, elevatorSlots, lastUpdateYearIndex/Day) on `FarmState.competitors` (`types.ts:524`); `assertCompetitors` enforces bounded arrays, unique slot ids, `0 ≤ bookedUnits ≤ capacityUnits`, `0 ≤ farmBookedUnits ≤ capacityUnits`, non-empty ids and a valid optional date. | source-verified |
| Observation / alert | `observe-views.ts#sales/elevator slice` (1941–1969) lists slot id, capacity, booked, farmBooked, available and owner plus `bookedUnitsByOwner`; `observe-alerts.ts` (3268–3282) raises a `get_elevator_slots` alert on a fully booked slot. | source-verified |
| Ledger / NAV settlement | None at opening; NPC NAV/cash are published rows only and never enter the farm ledger. `scoreFarmRun` applies a separate occupancy-based adjustment (`scoring.ts#npcCapacityNavAdjustmentCents` 1250–1266), not opening competitor NAV. | source-verified |
| Exact source symbols | `engine/competitor-arena.ts#competitorOpeningEconomics` (57–79), `#competitorJitter` (51–54), `#competitorBookedUnits` (34–38), `#bookedUnitsForContractorPct` (28–31), `#elevatorSlots` (110–150), `#createCompetitorArenaState` (153–169), `#publicCompetitorRows` (185–192); `engine/facade.ts#createRun` (190–219); `runner/competitors.ts#competitorFarm` (48–68). | source-verified |

## Notes and boundary

- The runner path `runner/competitors.ts#createCompetitorArena` (71–86) also calls
  `competitorOpeningEconomics`, so the two published opening paths share one
  economics authority; it is a helper with **no live production caller** and is
  reconstructed inside `get_competitors` from the persisted engine arena.
- Seed `'7'` changes NAV/standing jitter only; `competitorBookedUnits` is a pure
  function of the catalog `contractor_capacity_pct` and therefore seed-independent
  (1750 / 1000 / 2750 / 500 bu per definition → see `03-contention.md`).
- `lat.md/events-markets.md` line 45 is a **committed-artifact** statement of
  intent; the matching current symbols above are the source-verified reality.

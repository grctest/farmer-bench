# Stage 5 — Reporting

**Question.** Is relative rank disclosed beside the farm, kept out of the official
board and fairness evidence, and are competitors absent from the leaderboard?

**Verdict: FULLY FUNCTIONAL (all applicable gates pass).**

## Evidence matrix

| Gate | Status | Evidence | Class |
| --- | --- | --- | --- |
| Exposed — relative rank visible beside farm | **Pass** | `advanced-systems.ts#competitorsTool` publishes `relativeNavRows` (3007–3010, 3041) from `runner/competitors.ts#relativeNavRanking` (273–307), which explicitly inserts the farm row and shares ranks on exact ties. `get_competitors` also publishes `competitors: publicCompetitorRows(...)` (3035). | source-verified |
| No hidden-state leakage | **Pass** | `publicCompetitorRows` copies each row and its `cropIds` array (`competitor-arena.ts:185–192`); the tool reconstructs a `CompetitorArena` only from published fields (advanced-systems.ts:2955–2978) and the description states no hidden NAV or sale price is exposed (2945–2946). The arena itself never reads farm private state (`competitor-arena.ts:1–7, 282–300`). | source-verified |
| Kept out of official score | **Pass** | `runner/competitors.ts#relativeNavRanking` is called only from `advanced-systems.ts:3007` (read tool) and `validity/competitors.ts#relativeNavEvidence` (37). `scoreFarmRun` (`scoring.ts:1291–1338`) never calls it; the only NPC-derived score input is `-bps` of arena occupancy via `#npcCapacityNavAdjustmentCents` (1250–1266), applied symmetrically to opening and terminal bases (1317–1338). | source-verified |
| Kept out of official board | **Pass** | `season/reports.ts:264` builds the board from `manifestsToResultRecords(ranked)`; `runner/results.ts#buildLeaderboard` (1160+) consumes only schema-valid attempt records; `runner/rankability.ts#isRankable` and V1–V10 validity gates operate on attempt manifests. No NPC row is created in `results.ts`. | source-verified |
| Kept out of fairness evidence | **Pass** | `validity/competitors.ts#relativeNavEvidence` (33–51) returns context-only `farmRank`, `beatingFarm`, `rows`, is marked conceptually `ranked:false` in `lat.md/validity-evidence.md` line 47, and has **no live caller** — it does not feed a V-gate. | source-verified / committed-artifact (doc) |
| Repeatable / no cross-season bleed | **Pass** | `relativeNavRanking` is a pure projection over the supplied arena and farm NAV; the arena is rebuilt fresh each `createRun` (`facade.ts:197–205`); no result record carries a competitor id. | source-verified |
| Settled and durable | **Pass** | NAV settlement is the farm's own dual-basis score (`scoring.ts#computeNav`/`#forcedLiquidationNav`/`#scoreFarmRun`); NPCs have NAV/cash rows in arena state only and no ledger line. `CHANGELOG.md:65` describes "unofficial competitor standings" on the neighbours desk — a **committed-artifact** statement consistent with the read-only reporting. | source-verified / committed-artifact |

## Complete operational trace

| Element | Detail | Class |
| --- | --- | --- |
| Public tool / action | `get_competitors` (read-only) is the sole agent-facing rank readout. `get_shared_market` publishes arena summary but **not** `relativeNavRows` (`foundation.ts#sharedMarketReport` 915–1012). No write tool changes rank. | source-verified |
| Exact schema / registration / availability | `advanced-systems.ts#competitorsTool`: `name:'get_competitors'`, `domain:'competitors'`, `action:'get_status'`, `phase:'*'`, `readOnly:true`, fallback schema, no `available`/`prerequisite` predicate; registered via `advancedSystemsToolEntries` (3088) into `TOOL_REGISTRY` (`registry.ts:844–905`). | source-verified |
| Handler | `competitorsTool.invoke` (2947–3070): builds `arena`, calls `shareArenaCapacity`, `competitorArenaSummary`, `clearSharedMarket`, `relativeNavRanking`, `computeNav(state).total` (3008), returns data at 3030–3068. | source-verified |
| Engine mutation | None. All reporting handlers are read-only. | source-verified |
| Scheduler / Night caller | None. Score reporting is a season/seam operation (`scoring.ts#scoreFarmRun`), not a competitor tick. | source-verified |
| Persisted state & invariants | `state.competitors` arena rows are the only persisted NPC data; `assertCompetitors` bounds them (`invariants-advanced-systems.ts:710–747`). Result manifests carry no competitor identity. | source-verified |
| Observation / alert | `relativeNavRows` includes `rank`, `navCents`, `relativeToFarmPct`, `isFarm`; `relativeNavEvidence` adds `beatingFarm` ids; `CHANGELOG.md:65` calls the desk standings "unofficial". | source-verified / committed-artifact |
| Ledger / NAV settlement | Farm NAV only. `scoreFarmRun` (1291–1338) applies the occupancy adjustment to `environmentalQuality` and `total` in both bases via `withNpcCapacityAdjustment` (1268–1278); NPC NAV/cash never enters a ledger or a leaderboard record. | source-verified |
| Exact source symbols | `runner/competitors.ts#relativeNavRanking` (273–307), `#RelativeNavRow` (259–267); `validity/competitors.ts#relativeNavEvidence` (22–51); `advanced-systems.ts#competitorsTool` (2937–3071); `scoring.ts#scoreFarmRun` (1291–1338), `#npcCapacityNavAdjustmentCents` (1250–1266); `season/reports.ts:264`; `runner/results.ts#buildLeaderboard` (1160+); `runner/rankability.ts#isRankable`; `lat.md/validity-evidence.md:47`; `CHANGELOG.md:65`. | source-verified / committed-artifact where noted |

## Notes

- Two runner helpers are published with **no live caller** and are not implemented
  loops: `runner/competitors.ts#advanceCompetitorArena` (94–134) and
  `#createCompetitorArena` (71–86). `lat.md/runner-internals.md:59–61` names the
  former as the arena-advancing authority, which is **documentation drift**; the
  live authority is `engine/competitor-arena.ts#advanceCompetitorArenaState`
  wired by `dispatcher.ts#createSession` and `facade.ts#endPhase`. This is recorded
  in `findings-and-fixes.md` as a Low documentation fix (F109-07) and is not a
  claim about runtime behaviour (no probe run).
- No live model provider was invoked; relative-rank profitability is not claimed.

# Stage 5 — Reporting

**Question:** does `relativeNavRanking` report upside or downside beside the
farm without mixing into the official leaderboard?

**Verdict: Fully functional** (source-verified), with Medium/Low readout caveats.

**Audit record:** seed `npc-prairie-audit-2026`, ruleset `realism_v1`, canonical
`standard` opening, 365-day horizon. Reporting is seed-independent.

## Evidence matrix

| Gate | Catalog row / input | Arena handler | Engine mutation | Observation | Ledger / NAV effect | Exact symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|
| Exposed | four arena rows | `relativeNavRanking(farmNav, arena)` | none (pure) | `relativeNavRows` | none | `src/farmbench/runner/competitors.ts#relativeNavRanking` (273–307) | source-verified | Pass |
| Reachable | `get_competitors` tool | handler calls it with `computeNav(state).total` | none | tool data | none | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` (3007–3010) | source-verified | Pass |
| Executed | farm NAV + 4 NPC NAVs | rows sorted by NAV desc; ties share rank | none | farm row plus 4 NPC rows | none | `#relativeNavRanking` | source-verified | Pass |
| Effective | row NAVs | `relativeToFarmPct = round((row − farm)/|farm| × 10,000)/100`; 0 when farm NAV = 0 | none | upside/downside % | none | `#relativeNavRanking` (299–305) | source-verified | Pass |
| Observable | tool description | "NAV ranks beside the farm" | none | published | none | `docs/reference/tools/competitors.json` | committed-artifact | Pass |
| Not official | no competitor input to result records | `buildLeaderboard` / `buildSeasonLeaderboard` consume attempt manifests only | none | `BoardSource` is `official` in production; `tagBoardRows(..., 'neighbour')` has no production caller | none | `src/farmbench/runner/results.ts#buildLeaderboard`; `src/farmbench/season/reports.ts#tagBoardRows` (366–367) | source-verified | Pass |
| Settled | none | read-only tool (`readOnly: true`, phase `*`) | returns `state` unchanged | no state change | none | `#competitorsTool` | source-verified | Pass |

## Full trace

1. **Input rows.** `get_competitors` builds a runner `CompetitorArena` literal
   from `state.competitors` (`advanced-systems.ts`, 2955–2978): id, name,
   behaviour from the catalog definition, acres, crops, crew, machines,
   contractor %, standing, NAV, cash and last action day.
2. **Farm NAV.** `computeNav(state).total` is the holding-basis NAV *without*
   the arena adjustment. It is a real engine mark, not a caller value.
3. **Ranking.** `relativeNavRanking` adds the farm row explicitly, sorts by NAV
   descending, assigns equal NAV the same rank, and computes each row's
   percentage relative to the farm (`Math.abs` denominator).
4. **Observation.** The rows are returned only in the tool payload. The
   observation's `slices.elevator` block separately publishes slot occupancy
   (`observe-views.ts`, 1941–1977), and the web competitor board labels NAV rows
   as unofficial context (`lat.md/web-client.md#Competitor board`).
5. **Ledger / NAV.** Nothing posts. No competitor row enters a
   `RunResultRecord`, a season manifest or a leaderboard; `buildLeaderboard`
   has no competitor input, and the only production `tagBoardRows` calls use
   `'official'` (`season/reports.ts`, 366–367).
6. **Validity path.** `relativeNavEvidence` (`src/farmbench/validity/competitors.ts`)
   wraps the same ranking as context-only evidence and is marked non-ranking;
   it never feeds a score.

## Caveats recorded in this stage

- The farm row uses unadjusted `computeNav`, while the scored NAV applies the
  −20 bps arena adjustment (NP-10); the rank is context, but the two numbers
  differ by 0.2%.
- `competitorArenaSummary` (spread into the same payload) mixes a 7-day slot
  total with per-day owner units and publishes `npcContractorCapacityPct: 120`
  as a percentage (NP-12).
- No "published band" for competitor returns is disclosed; only point NAVs.

## Limits

No tool was invoked. The unofficial-board separation is proved by the absence
of any competitor input on the leaderboard path, not by an executed query.

# Stage 5 - Reporting

Fixed config: seed `audit-npc-orchard-2026`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour is not re-probed.

Question: does `relativeNavRanking` place the competitor beside the farm without mixing it into the official leaderboard or revealing hidden reservations?

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `relativeNavRanking` (runner), `relativeNavEvidence` (validity), `publicCompetitorRows` (engine); tools `get_competitors`, `get_shared_market`, `get_elevator_slots` | source-verified | pass |
| Reachable | `get_competitors` calls `relativeNavRanking(computeNav(state).total, arena)`; the web Neighbours desk renders `competitor-plan.ts#relativeNav`; `relativeNavEvidence` is exported for validity but has no production caller | source-verified | pass |
| Executed | Rows include an explicit farm row (`isFarm: true`), sorted by NAV descending, ties sharing a rank | source-verified | pass |
| Effective - unofficial | `buildLeaderboard` consumes only run result records; no competitor row enters it; web note "Relative NAV is context only, never part of the official score." | source-verified | pass |
| Effective - beside the farm | Farm row uses `computeNav` (unadjusted); scored NAV applies the arena adjustment, so the two differ by 0.2% | source-verified | partial |
| Observable | Rows carry rank, id, name, NAV and relative %; standing/band are dropped; the arena publishes no band | source-verified | partial |
| Hidden reservations | No seed, RNG state or per-slot private reservation is published; competitor NAV/cash/standing are intentionally public | source-verified | pass |
| Settled | Reporting is read-only; no ledger or NAV mutation | source-verified | pass |

## Full trace

| Step | Public surface | Catalog row | Handler / symbol | Engine mutation | Observation | Ledger / NAV effect | Evidence class |
|---|---|---|---|---|---|---|---|
| Arena rows | `get_competitors` | all rows | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` | none | `competitors: publicCompetitorRows(state.competitors)` | none | source-verified |
| Relative NAV | `get_competitors` | all rows | `src/farmbench/runner/competitors.ts#relativeNavRanking` | none | `relativeNavRows` (`rank`, `navCents`, `relativeToFarmPct`, `isFarm`) | none | source-verified |
| Validity evidence | (no live caller) | all rows | `src/farmbench/validity/competitors.ts#relativeNavEvidence` | none | `farmRank`, `beatingFarm`, `rows` | none | source-verified |
| Web desk | Neighbours desk | all rows | `src/_astro/src/game/competitor-plan.ts#relativeNav` / `competitorRows` | none | unofficial table with "Band: not reported" when absent | none | source-verified |
| Official board | season report / leaderboard | - | `src/farmbench/runner/results.ts#buildLeaderboard`, `src/farmbench/season/reports.ts#tagBoardRows` | none | `BoardSource 'official'` rows only; no producer for `'neighbour'` exists | none | source-verified |

## Source-derived arithmetic

- At open the farm NAV is 35,110,638c (committed artifact) while the four NPCs are 52M, 165M(±2%), 420M(±2%) and 780M(±2%) cents: every NPC, including the orchard at ~4.6-4.8x the farm, stands above the farm. The farm row is rank 5 of 5.
- During the year the orchard compounds at 12..16 bps/day (+55% to +79%) while the committed scripted-year artifact records the farm falling from 35.1M to 7.6M-18.5M cents across seeds 1-3. The gap widens monotonically (NO-17).
- A tie shares a rank: two rows with equal `navCents` get the earlier row's rank, which is the documented behaviour and is covered by committed tests (not run).

## Notes

- The official board is untouched by the arena: there is no code path that converts competitor rows into leaderboard entries. The `'neighbour'` member of `BoardSource` is a type with no producer, so "relative NAV beside the official board" is realised only inside `get_competitors` and the web desk, not as a tagged board view in the season report.
- The farm NAV shown in the relative row is `computeNav(state).total`, i.e. without `npcCapacityNavAdjustmentCents`; the leaderboard uses `scoreFarmRun`, which includes it. A reader comparing the unofficial row to the official score sees a 0.2% discrepancy (NO-10).
- `RelativeNavRow` publishes no standing or band even though `NpcCompetitorState` carries standing; the arena has no band field at all. The web desk's Band column therefore renders "not reported".
- The `get_competitors` description says "no hidden NAV or sale price is exposed", while the payload publishes each competitor's exact `navCents` and `cashCents` by design (`publicCompetitorRows` is documented as public-safe). The wording is ambiguous rather than a state leak; no seed or private farm state is disclosed.
- Tool reachability in the text prompt: `get_competitors` is not in `INFORMATION_DOMAIN_TOOL_NAMES` or `EXPANSION_TOOL_NAMES`, and the text prompt caps tool names at 200 of roughly 500 registered tool-name literals, so it can fall past the cut (native schemas remain complete). The exact rendered slice was not re-probed (NO-16). `get_elevator_slots` is kept visible by the elevator alerts' enabling tool.

**Verdict: Partially functional.** The competitor is correctly kept unofficial and beside the farm, and no hidden reservation is leaked; the farm NAV shown is not the scored NAV, the published band is absent, and no neighbour board view exists.

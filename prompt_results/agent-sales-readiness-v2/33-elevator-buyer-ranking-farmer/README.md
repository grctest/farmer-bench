# Elevator buyer ranking farmer — agentic readiness audit (v2)

This folder audits whether an agent playing the **net-revenue buyer-ranking** strategy can enumerate elevator alternatives, reject a caller-supplied basis, rely on engine basis and freight to pick a destination, and see a competitor filling capacity change queue or price over a full 365-day season. It holds no co-op equity and signs no forwards. Findings were re-derived from **current** source; v1 gaps now fixed are listed in [findings-and-fixes.md](findings-and-fixes.md#resolved-since-v1).

## Scope and method

- Grounded in `README.md` and [[lat.md/events-markets]], [[lat.md/community-welfare]], [[lat.md/marketing-channels]], [[lat.md/validity]], [[lat.md/validity-evidence]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]].
- Traced `elevatorBuyerAlternatives`, `elevatorQueueThroughput`, `rankHaulDestinations`, `createCompetitorSystem`, caller-price/basis rejection, catalog premiums, dispatcher wiring and settlement into cash/NAV/standing.
- One fixed-seed (`--seed 1`) CLI probe attempted and failed three times with injected I/O errors; no runtime result is fabricated. No live model provider was used. See F-08.

## Verdict

**Partially ready.** Ranking is live, net-revenue sorting includes queue idle cost, competitor occupancy now feeds the queue, caller price/basis/premium are ignored with `ignoredArgs`, and the ranked buyer id reaches settlement — but **the engine has no basis data for any eligible buyer**, so every elevator alternative has identical price/premium and the winner is always the shortest-haul `spot_elevator`.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `get_elevator_matrix` previews ranked offers, but observation has no buyer-economics view and the read tool's quantity arg is not schema-expressible. |
| 2. Alternatives | [stage-2-alternatives.md](stage-2-alternatives.md) | `elevatorBuyerAlternatives` is live with real net-revenue math, but all eligible buyers quote identical economics. |
| 3. Basis rejection | [stage-3-basis-rejection.md](stage-3-basis-rejection.md) | Caller price/basis/premium are rejected with `ignoredArgs`; caller basis has no advertised argument. |
| 4. Competitor occupancy | [stage-4-competitor-occupancy.md](stage-4-competitor-occupancy.md) | Arena slots now feed queue and ranking when the arena is seeded, but it is opt-in and the booked units are a fixed 40% constant. |
| 5. Queue interaction | [stage-5-queue-interaction.md](stage-5-queue-interaction.md) | Queue idle cost is subtracted from net revenue and posted to cash when charged. |
| 6. Rank tool | [stage-6-rank-tool.md](stage-6-rank-tool.md) | Four live callers exist; explicit `dest` silently bypasses ranking and two doc-named helpers are dead. |
| 7. Realized buyer | [stage-7-realized-buyer.md](stage-7-realized-buyer.md) | Ranked buyer id is persisted on the lot and used at settlement; premium/basis are zero for all eligible channels. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash/NAV settlement exists; no ranked-buyer artifact and prose baseline drifts from JSON. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-08, severity-ranked, plus verified fixes and recommended order. |

## Cross-cutting facts

- `elevatorBuyerAlternatives` (`src/farmbench/engine/elevator.ts:469-548`) computes gross, basis, premium, moisture discount, drying, freight and `queueIdleCents` into `netRevenueCents` (`:506-523`) and sorts on net revenue / wait / id (`:542-547`). [[lat.md/marketing-channels#Elevator and freight]]
- `rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:178-266`) is called by `get_elevator_matrix` (`:439`), `haul_load` (`:569`), `settle_elevator` (`:863`) and `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:202`); storage overflow adds a fifth (`src/farmbench/tools/registry/storage.ts:752`).
- `engineBuyerTermsOverrides` (`logistics.ts:146-167`) reads `extendedSystems.marketSalePaths.buyerTermsOverrides` but has **no production writer**; catalog premiums exist only on `channel_type:'direct'` channels (`src/farmbench/catalog/data/markets/markets.json`), which ranking filters out (`logistics.ts:212-218`).
- `competitorQueueBuForDay` (`logistics.ts:135-143`) reads `state.competitors.elevatorSlots`, fed into ranking at `:211,224-257` and settlement at `:300`; `state.competitors` is populated only with an explicit run config or `options.competitors === true` (`src/farmbench/engine/facade.ts:157-168`), and `bookedUnits` is a fixed 40% of 5,000 (`src/farmbench/engine/competitor-arena.ts:21-23,98-108`). [[lat.md/events-markets#Supply shocks and competitors]]
- `applyHaulWorkOrder` persists `buyerId: effectData.dest` (`src/farmbench/engine/crop-haul.ts:93`), and `settle_elevator` reads it back (`logistics.ts:856-862`) and ignores caller price/basis/premium with `ignoredArgs` (`:1307-1311`).
- `get_elevator_matrix` (`logistics.ts:403-507`) has no fallback-schema entry (`src/farmbench/tools/input-schema-fallbacks.json`), and `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:346-468`) omits `bushels`/`quantityBu`/`dest`. [[lat.md/tool-domains#Schema fallbacks]]
- `selectElevatorBuyer` (`src/farmbench/engine/elevator.ts:551`) and `elevatorSettlementCents` (`:264-279`) are only re-exported (`src/farmbench/public/engine.ts:476,814`), with no production caller.
- `docs/reference/scripted-year-baseline.json` records seed 1–3 profitCents −470,673 / +883,993 / +1,511,275 with no ranked-buyer scenario; `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote different values. [[lat.md/validity#Publication gates]]

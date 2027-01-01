# Verification

Re-derived 2026-12-29 against the current `src/` and `lat.md/` tree with fixed-seed dispatcher probes.

## Cited anchors (resolved)

| Anchor | File present | Symbol present | Live caller (src, excluding public barrels/tests) |
|---|---|---|---|
| `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives` | yes | yes | `src/farmbench/tools/registry/logistics.ts:570` (`rankHaulDestinations`) |
| `src/farmbench/engine/elevator.ts#elevatorQueueThroughput` | yes | yes | `elevatorQueueCost` (`elevator.ts:129`) → `elevatorBuyerAlternatives` (`elevator.ts:613`) |
| `src/farmbench/engine/elevator.ts#selectElevatorBuyer` | yes | yes | **none** (tests + public barrel only) |
| `src/farmbench/engine/elevator.ts#destinationRealizedPriceCents` | yes | yes | `logistics.ts#settle_elevator` / `get_elevator_matrix` |
| `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` | yes | yes | `get_elevator_matrix`, `haul_load`, `sell_spot`, `settle_elevator`, `storage.ts:2163` |
| `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem` | yes | yes | `src/farmbench/runner/dispatcher.ts:466`, `src/farmbench/engine/facade.ts:317` |
| `src/farmbench/engine/competitor-arena.ts#competitorQueueBuForAbsoluteDay` | yes | yes | `logistics.ts#competitorQueueBuForDay` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | observation tool |
| `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | yes | yes | `observe-views.ts:7969` |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | `settle_elevator`, `sell_spot` |
| `src/farmbench/tools/input-schema-fallbacks.ts` / `.json` | yes | yes | registry schema generation |

## lat.md references resolved

- `lat.md/events-markets.md` (buyer bids/basis, supply shocks, competitors)
- `lat.md/community-welfare.md` (counterparty reputation, buyer standing)
- `lat.md/marketing-channels.md` (elevator/freight, ranking, settlement tickets)

## Evidence classes by document

| Document | Evidence class |
|---|---|
| `01-orientation.md` | `runtime-probed` (observation keys) + `source-verified` |
| `02-alternatives.md` | `runtime-probed` (ordering) + `source-verified` (caller chain) |
| `03-basis-rejection.md` | `runtime-probed` (all four rejection cases) |
| `04-competitor-occupancy.md` | `runtime-probed` (scenario matrix) + `source-verified` |
| `05-queue-interaction.md` | `runtime-probed` (rank vs haul queue) + `source-verified` |
| `06-rank-tool.md` | `runtime-probed` (matrix reachability) + `source-verified` |
| `07-realized-buyer.md` | `runtime-probed` (full loop, book cap) |
| `08-settlement-and-evidence.md` | `runtime-probed` (cash, NAV, reputation) + `source-verified` (replay) |
| `findings-and-fixes.md` | mixed, each finding cites a probe or symbol |

## Anchors checked

- Missing anchors: 0
- Named symbols with zero live callers: 1 (`selectElevatorBuyer`) — recorded as F6
- lat.md references unresolved: 0

## Limits

- A full 1,460-tick season was not ticked; see `probe-evidence.md` for the exact probe setup.
- Probes inject harvested corn lots rather than growing a crop, because a live harvest spans most of a season.

## Post-implementation verification (2026-12-31)

Fresh verification ran against the working tree after the fixes in `findings-and-fixes.md#implementation-status-2026-12-31`.

| Command | Result |
|---|---|
| `bun test tests/unit/sales-tails-ranking.test.ts tests/unit/agent-sales-readiness-v2-elevator-ticket.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/agent-sales-readiness-v2-buyer-ranking.test.ts` | 11 pass, 0 fail (low-book settle, full loop, queue parity, daily occupancy, pricing rejection, basis, observation slice, scenario) |
| `bun test tests/unit/agent-sales-readiness-v2-haul-booking-queue.test.ts tests/unit/engine/enh-competitor-arena-authority.test.ts` | 31 pass, 0 fail |
| `bun test tests/unit/runner/p0-driver-evidence.test.ts -t elevator_buyer_ranking` | 2 pass, 0 fail |
| `bun prompt_results/agent-sales-readiness-v2/33-elevator-buyer-ranking-farmer/run/probe-basis.ts` | all caller pricing aliases → `INVALID_SALE` / `CALLER_PRICING_IGNORED` |
| `bun prompt_results/agent-sales-readiness-v2/33-elevator-buyer-ranking-farmer/run/probe-regression-fixed.ts` | `settle` OK: 500 bu, book 100,000c, paid 236,500c (473c/bu, premium 9, basis 4); occupancy varies by day |
| `bunx biome check <touched files>` | no errors (8 pre-existing warnings) |
| `bun run types` | killed after ~3 minutes (environment-limited, not completed) |

Notes:
- `tests/unit/runner/p0-driver-evidence.test.ts` run in full still reports 7 failures in unrelated scenarios (`limit_order_fill`, `futures_options_settlement`, `energy_biogas_ecosystem_credits`, `forage_byproduct_sale`, `scripted_farm_year`); the new `elevator_buyer_ranking` cases pass.
- The catalog now carries `basis_cents_per_bu`, so `NOOP_GOLDEN_CATALOG_HASH` and the reference-year scenario count are stale; they were not regenerated.
- `run/probe-settle.ts` from the original audit now stops at the booking step because the matrix excludes direct channels and the top buyer's delivery slot is morning; `run/probe-regression-fixed.ts` supersedes it for fresh evidence.
- `tests/unit/tool-schema-parity.test.ts` currently fails at `no generated tool advertises a rejected caller price alias` because an unrelated in-tree WIP adds `IGNORED_SALE_PRICE_ARGS` to `sell_spot`'s fallback schema; the failure reproduces on keys that predate this work. `tests/unit/observation-completeness-sales.test.ts` fails one herd-NAV test (`NAV bucket livestock must be a safe integer`), also unrelated to buyer ranking.
